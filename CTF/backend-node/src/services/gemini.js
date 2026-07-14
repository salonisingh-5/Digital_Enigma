require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { Pool } = require('pg');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const pool  = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  database: process.env.DB_NAME     || 'ctf_platform',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  port:     5432,
});

function getModel() {
  return genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
}

// ── 1. HINT — 3 levels, Gemini generates each ────────────────────────────────
async function getHint(playerId, challengeId, challengeInfo, requestedLevel) {
  const model = getModel();

  // Get player performance stats
  let playerStats = { solves: 0, fails: 0, successRate: 0, total_score: 0 };
  try {
    const statsRes = await pool.query(`
      SELECT
        p.total_score,
        COUNT(s.id) FILTER (WHERE s.is_correct = true)  AS solves,
        COUNT(s.id) FILTER (WHERE s.is_correct = false) AS fails
      FROM players p
      LEFT JOIN submissions s ON s.player_id = p.id
      WHERE p.id = $1
      GROUP BY p.total_score
    `, [playerId]);

    if (statsRes.rows.length) {
      const r      = statsRes.rows[0];
      const solves = parseInt(r.solves || 0);
      const fails  = parseInt(r.fails  || 0);
      playerStats  = {
        solves,
        fails,
        total_score:  parseInt(r.total_score || 0),
        successRate:  solves + fails > 0 ? solves / (solves + fails) : 0,
      };
    }
  } catch (e) {
    console.error('Stats fetch error:', e.message);
  }

  const nextLevel = requestedLevel || 1;

  // Adaptive tone based on player performance
  let playerContext = '';
  if (playerStats.successRate > 0.6) {
    playerContext = 'Experienced player with good solve rate. Be subtle and cryptic — just point in the right direction.';
  } else if (playerStats.successRate > 0.3) {
    playerContext = 'Intermediate player. Give a moderate hint with clear direction but not full solution.';
  } else {
    playerContext = 'Struggling player. Be warm, encouraging, and more explicit in your guidance.';
  }

  const levelDirectives = {
    1: `Give a VERY VAGUE conceptual hint (Level 1 - Gentle Nudge):
- Do NOT name the specific technique, tool, or algorithm
- Just hint at the general category or way of thinking
- Maximum 2 sentences
- Example: "Think about how ancient warriors might have protected messages..."`,

    2: `Give a MODERATE hint (Level 2 - Getting Warmer):
- Name the specific technique or tool needed
- Explain what it does conceptually but NOT the exact steps or commands
- Maximum 3 sentences
- Example: "This challenge uses Caesar cipher, a substitution cipher. Each letter is shifted by a fixed amount..."`,

    3: `Give a DETAILED step-by-step walkthrough (Level 3 - Step by Step):
- Explain exactly what to do, step by step
- You may mention specific tools, commands, or code snippets
- Maximum 5 sentences
- DO NOT reveal the actual flag value (don't write CTF{...} with the answer)
- Example: "Open your browser console and type: atob('encoded_string'). The result will show the flag in CTF format."`,
  };

  const prompt = `You are Enigma AI, an expert CTF (Capture The Flag) mentor on a cybersecurity learning platform.

CHALLENGE DETAILS:
- Title: ${challengeInfo.title}
- Zone/Category: ${challengeInfo.zone}
- Description: ${challengeInfo.description}
- Difficulty: ${challengeInfo.difficulty}/3

PLAYER PERFORMANCE:
- Total score: ${playerStats.total_score} points
- Challenges solved: ${playerStats.solves}
- Wrong attempts: ${playerStats.fails}
- Adaptive note: ${playerContext}

HINT LEVEL REQUESTED: ${nextLevel} of 3

YOUR TASK:
${levelDirectives[nextLevel]}

STRICT RULES:
1. NEVER reveal the actual flag value
2. Focus specifically on THIS challenge
3. Be educational and encouraging
4. Plain text only — no markdown, no bullet points
5. Respond with ONLY the hint text, nothing else`;

  try {
    const result = await model.generateContent(prompt);
    const hint   = result.response.text().trim();

    // Save hint level to DB
    try {
      await pool.query(
        `INSERT INTO ai_sessions (player_id, challenge_id, hint_level, last_updated)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (player_id, challenge_id)
         DO UPDATE SET
           hint_level   = GREATEST(ai_sessions.hint_level, $3),
           last_updated = NOW()`,
        [playerId, challengeId, nextLevel]
      );
    } catch (dbErr) {
      console.error('Session save error:', dbErr.message);
    }

    return { hint, hintLevel: nextLevel, maxLevel: 3 };

  } catch (geminiErr) {
    console.error('Gemini hint error:', geminiErr.message);

    // Fallback hints if Gemini fails
    const fallbacks = {
      1: {
        crypto:    'Think about classical methods of hiding messages that have been used for thousands of years.',
        web:       'Your browser stores more information than you might think. Look around in the developer tools.',
        forensics: 'Files often contain more information than what is immediately visible to the eye.',
        database:  'Databases expose their own structure if you know the right questions to ask.',
      },
      2: {
        crypto:    'This uses a Caesar cipher — a substitution cipher where each letter is shifted by a fixed number of positions.',
        web:       'Check your browser DevTools (F12) under the Application tab. Look at Cookies and Local Storage.',
        forensics: 'Use a tool called exiftool to read metadata from image files. Install it and run: exiftool filename.jpg',
        database:  'SQL databases have system tables that list all other tables. Try querying sqlite_master or information_schema.',
      },
      3: {
        crypto:    'Open a text editor and shift each letter backwards by 3 positions (A=Z-2, K=H, H=E, O=L). The message says Hello World. Format it as CTF{word1_word2}.',
        web:       'Press F12, go to Application tab, click Cookies on the left, select localhost. Find a cookie named "flag" and copy its value.',
        forensics: 'Run this command: exiftool image.jpg and look for a field called "Comment" or "UserComment" — it contains the flag.',
        database:  "Run this SQL query: SELECT name FROM sqlite_master WHERE type='table'; — the table names form the flag.",
      },
    };

    const hint = fallbacks[nextLevel]?.[challengeInfo.zone]
      || `Level ${nextLevel} hint: Research ${challengeInfo.zone} techniques commonly used in CTF competitions.`;

    // Still save hint level even with fallback
    try {
      await pool.query(
        `INSERT INTO ai_sessions (player_id, challenge_id, hint_level, last_updated)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (player_id, challenge_id)
         DO UPDATE SET
           hint_level   = GREATEST(ai_sessions.hint_level, $3),
           last_updated = NOW()`,
        [playerId, challengeId, nextLevel]
      );
    } catch { /* ignore */ }

    return { hint, hintLevel: nextLevel, maxLevel: 3 };
  }
}

// ── 2. SUGGESTION — what to solve next ───────────────────────────────────────
async function getSuggestion(playerId) {
  try {
    const res = await pool.query(`
      SELECT
        p.total_score,
        COUNT(s.id) FILTER (WHERE s.is_correct)                             AS solves,
        COUNT(s.id) FILTER (WHERE NOT s.is_correct)                         AS fails,
        AVG(CASE WHEN s.is_correct THEN 1.0 ELSE 0 END)                     AS success_rate,
        ARRAY_AGG(DISTINCT c.zone)       FILTER (WHERE s.is_correct = true) AS solved_zones,
        MAX(c.difficulty)                FILTER (WHERE s.is_correct = true) AS max_diff_solved
      FROM players p
      LEFT JOIN submissions s ON s.player_id = p.id
      LEFT JOIN challenges c  ON c.id = s.challenge_id
      WHERE p.id = $1
      GROUP BY p.total_score
    `, [playerId]);

    const d             = res.rows[0] || {};
    const solves        = parseInt(d.solves || 0);
    const fails         = parseInt(d.fails  || 0);
    const successRate   = parseFloat(d.success_rate || 0);
    const maxDiff       = parseInt(d.max_diff_solved || 0);
    const solvedZones   = d.solved_zones || [];

    // Get unsolved challenges
    const unsolvedRes = await pool.query(`
      SELECT c.* FROM challenges c
      WHERE c.id NOT IN (
        SELECT challenge_id FROM submissions
        WHERE player_id = $1 AND is_correct = true
      )
      ORDER BY c.difficulty ASC
      LIMIT 12
    `, [playerId]);

    const unsolved = unsolvedRes.rows;
    if (!unsolved.length) {
      return {
        nextChallenge:  'All Solved!',
        zone:           'all',
        reason:         'You have solved all challenges. Incredible!',
        weakness:       'Keep practicing to maintain your skills.',
        message:        '🏆 You are a CTF Champion!',
      };
    }

    const model  = getModel();
    const prompt = `You are an adaptive CTF learning coach. Suggest the best next challenge.

Player stats:
- Score: ${d.total_score || 0}, Solved: ${solves}, Fails: ${fails}
- Success rate: ${(successRate * 100).toFixed(0)}%
- Hardest solved: ${maxDiff}/3
- Zones explored: ${solvedZones.join(', ') || 'none'}

Available unsolved challenges:
${unsolved.map(c => `- [${c.zone}] "${c.title}" Difficulty:${c.difficulty}/3 ${c.base_points}pts`).join('\n')}

Respond in JSON only (no markdown):
{
  "nextChallenge": "<exact title from list above>",
  "zone": "<zone name>",
  "reason": "<why this suits them, 1-2 sentences>",
  "weakness": "<one skill to improve>",
  "message": "<motivational message, 1 sentence>"
}`;

    const result  = await model.generateContent(prompt);
    let   text    = result.response.text().replace(/```json|```/g, '').trim();

    try {
      return JSON.parse(text);
    } catch {
      return {
        nextChallenge: unsolved[0]?.title || 'Caesar\'s Secret',
        zone:          unsolved[0]?.zone  || 'crypto',
        reason:        'This challenge matches your current skill level.',
        weakness:      'Keep practicing across all zones.',
        message:       'Every expert was once a beginner. Keep going! 🚀',
      };
    }
  } catch (err) {
    console.error('Suggestion error:', err.message);
    return {
      nextChallenge: 'Caesar\'s Secret',
      zone:          'crypto',
      reason:        'Start with cryptography to build your foundation.',
      weakness:      'Practice more challenges.',
      message:       'Keep going! 🚀',
    };
  }
}

// ── 3. WEAKNESS ANALYSIS ──────────────────────────────────────────────────────
async function getWeaknessAnalysis(playerId) {
  try {
    const res = await pool.query(`
      SELECT
        c.zone,
        COUNT(s.id) FILTER (WHERE s.is_correct)     AS solves,
        COUNT(s.id) FILTER (WHERE NOT s.is_correct) AS fails,
        ROUND(AVG(CASE WHEN s.is_correct THEN 1.0 ELSE 0 END) * 100) AS success_rate
      FROM submissions s
      JOIN challenges c ON c.id = s.challenge_id
      WHERE s.player_id = $1
      GROUP BY c.zone
      ORDER BY success_rate ASC
    `, [playerId]);

    const zoneStats = res.rows;

    if (!zoneStats.length) {
      return {
        weakest_zone:   'Unknown',
        strongest_zone: 'Unknown',
        analysis:       'Solve some challenges first to unlock your weakness analysis!',
        tips:           ['Try Easy challenges in each zone', 'Start with Cryptography'],
      };
    }

    const model  = getModel();
    const prompt = `You are a CTF performance analyst. Analyze this player's zone performance.

Zone stats:
${zoneStats.map(z =>
  `- ${z.zone}: ${z.solves} solved, ${z.fails} fails, ${z.success_rate}% success`
).join('\n')}

Respond in JSON only (no markdown):
{
  "weakest_zone": "<zone with worst performance>",
  "strongest_zone": "<zone with best performance>",
  "analysis": "<2-3 sentences about their pattern and what it means>",
  "tips": ["<specific actionable tip 1>", "<specific actionable tip 2>", "<specific actionable tip 3>"]
}`;

    const result = await model.generateContent(prompt);
    let   text   = result.response.text().replace(/```json|```/g, '').trim();

    try {
      return JSON.parse(text);
    } catch {
      return {
        weakest_zone:   zoneStats[0]?.zone || 'web',
        strongest_zone: zoneStats[zoneStats.length - 1]?.zone || 'crypto',
        analysis:       'Focus on your weaker zones to become a well-rounded hacker.',
        tips:           ['Practice SQL injection basics', 'Learn base64 decoding', 'Try metadata tools'],
      };
    }
  } catch (err) {
    console.error('Weakness error:', err.message);
    return {
      weakest_zone: 'Unknown', strongest_zone: 'Unknown',
      analysis: 'Solve more challenges to unlock weakness analysis.',
      tips: ['Keep practicing!'],
    };
  }
}

// ── 4. AI CHAT ────────────────────────────────────────────────────────────────
async function chat(playerId, message) {
  try {
    const pRes = await pool.query(
      'SELECT username, total_score, tokens FROM players WHERE id=$1',
      [playerId]
    );
    const player = pRes.rows[0] || {};
    const model  = getModel();

    const prompt = `You are Enigma AI, a cybersecurity expert assistant on a CTF platform.
You help players learn hacking concepts, explain techniques, and guide their learning journey.

Player context:
- Username: ${player.username}
- Score: ${player.total_score} points
- Tokens: ${player.tokens}

Player message: "${message}"

Rules:
- Only discuss cybersecurity, CTF techniques, hacking concepts, and platform help
- If off-topic, redirect to cybersecurity learning
- Be friendly, educational, and encouraging
- Keep responses under 120 words
- Plain text only, no markdown
- Never help with illegal hacking — only ethical/CTF context`;

    const result = await model.generateContent(prompt);
    return { reply: result.response.text().trim() };

  } catch (err) {
    console.error('Chat error:', err.message);
    return { reply: 'AI is temporarily unavailable. Try again in a moment!' };
  }
}

// ── 5. PERFORMANCE SUMMARY ────────────────────────────────────────────────────
async function getPerformanceSummary(playerId) {
  try {
    const res = await pool.query(`
      SELECT
        p.username, p.total_score, p.tokens,
        COUNT(s.id) FILTER (WHERE s.is_correct)     AS solves,
        COUNT(s.id) FILTER (WHERE NOT s.is_correct) AS fails,
        COUNT(DISTINCT c.zone) FILTER (WHERE s.is_correct = true) AS zones_conquered,
        ARRAY_AGG(DISTINCT c.zone) FILTER (WHERE s.is_correct = true) AS solved_zones,
        MAX(c.difficulty) FILTER (WHERE s.is_correct = true)          AS max_diff,
        ROUND(AVG(CASE WHEN s.is_correct THEN 1.0 ELSE 0 END) * 100)  AS success_rate
      FROM players p
      LEFT JOIN submissions s ON s.player_id = p.id AND s.is_correct = true
      LEFT JOIN challenges c  ON c.id = s.challenge_id
      WHERE p.id = $1
      GROUP BY p.username, p.total_score, p.tokens
    `, [playerId]);

    const d = res.rows[0] || {};

    // Zone breakdown
    const zoneRes = await pool.query(`
      SELECT c.zone,
        COUNT(s.id) FILTER (WHERE s.is_correct)     AS solves,
        COUNT(s.id) FILTER (WHERE NOT s.is_correct) AS fails
      FROM submissions s
      JOIN challenges c ON c.id = s.challenge_id
      WHERE s.player_id = $1
      GROUP BY c.zone
    `, [playerId]);

    const zoneData    = zoneRes.rows;
    const allZones    = ['crypto', 'web', 'forensics', 'database'];
    const solvedZones = d.solved_zones || [];
    const untriedZones= allZones.filter(z => !solvedZones.includes(z));

    const model  = getModel();
    const prompt = `You are Enigma AI, a CTF performance analyst. Generate a detailed personal performance report.

Player: ${d.username || 'Unknown'}
Total score: ${d.total_score || 0} points
Tokens: ${d.tokens || 0}
Challenges solved: ${d.solves || 0} / 12
Wrong attempts: ${d.fails || 0}
Success rate: ${d.success_rate || 0}%
Zones completed: ${d.zones_conquered || 0}/4
Solved zones: ${solvedZones.join(', ') || 'none yet'}
Untried zones: ${untriedZones.join(', ') || 'all tried'}
Hardest difficulty solved: ${d.max_diff || 0}/3

Zone breakdown:
${zoneData.map(z => `- ${z.zone}: ${z.solves} solved, ${z.fails} fails`).join('\n') || '- No submissions yet'}

Write a personalized performance report covering:
1. Overall skill assessment
2. What they are strongest at
3. Main weakness to work on
4. Specific zone to focus on next (with reason)
5. One pro tip based on their stats
6. Motivational closing

Plain text only. Be specific, honest, encouraging. Under 150 words.`;

    const result  = await model.generateContent(prompt);
    const summary = result.response.text().trim();

    return {
      summary,
      stats: {
        solves:          parseInt(d.solves || 0),
        fails:           parseInt(d.fails  || 0),
        successRate:     parseInt(d.success_rate || 0),
        zonesConquered:  parseInt(d.zones_conquered || 0),
        maxDifficulty:   parseInt(d.max_diff || 0),
        recommendedZone: untriedZones[0] || solvedZones[0] || 'crypto',
      },
    };

  } catch (err) {
    console.error('Summary error:', err.message);
    return {
      summary: 'AI summary temporarily unavailable. Try again in a moment!',
      stats: {},
    };
  }
}

module.exports = {
  getHint,
  getSuggestion,
  getWeaknessAnalysis,
  chat,
  getPerformanceSummary,
};