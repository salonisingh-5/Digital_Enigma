const router   = require('express').Router();
const { Pool } = require('pg');
const auth     = require('../middleware/auth');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  database: process.env.DB_NAME     || 'ctf_platform',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  port:     5432,
});

const TOKEN_REWARDS = { 1: 10, 2: 25, 3: 50 };
const HINT_COSTS    = { 1: 10, 2: 20, 3: 30 };

// GET /api/challenges/solved  ← MUST be before /:id routes
router.get('/solved', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT c.id, c.zone, c.title
       FROM submissions s
       JOIN challenges c ON c.id = s.challenge_id
       WHERE s.player_id = $1 AND s.is_correct = true
       ORDER BY c.id`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Solved error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challenges
router.get('/', auth, async (req, res) => {
  try {
    const { zone } = req.query;
    const q = zone
      ? 'SELECT * FROM challenges WHERE zone=$1 ORDER BY difficulty'
      : 'SELECT * FROM challenges ORDER BY zone, difficulty';
    const result = await pool.query(q, zone ? [zone] : []);
    res.json(result.rows);
  } catch (err) {
    console.error('Get challenges error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/challenges/:id/submit
router.post('/:id/submit', auth, async (req, res) => {
  const { flag }    = req.body || {};
  const playerId    = req.user.id;
  const challengeId = parseInt(req.params.id);

  if (!flag) {
    return res.status(400).json({ error: 'Flag is required' });
  }

  try {
    // Get challenge
    const cRes = await pool.query(
      'SELECT * FROM challenges WHERE id=$1',
      [challengeId]
    );
    if (!cRes.rows.length) {
      return res.status(404).json({ error: 'Challenge not found' });
    }
    const challenge = cRes.rows[0];

    // Check already solved
    const dupRes = await pool.query(
      `SELECT id FROM submissions
       WHERE player_id=$1 AND challenge_id=$2 AND is_correct=true`,
      [playerId, challengeId]
    );
    if (dupRes.rows.length) {
      return res.json({
        success: false,
        message: '⚠️ Already solved! You already got points for this.'
      });
    }
// POST /api/challenges/:id/time — log solve time
router.post('/:id/time', auth, async (req, res) => {
  const { seconds } = req.body || {};
  const playerId    = req.user.id;
  const challengeId = parseInt(req.params.id);

  try {
    // Add time_seconds column if it doesn't exist
    await pool.query(`
      ALTER TABLE submissions
      ADD COLUMN IF NOT EXISTS time_seconds INTEGER
    `);

    await pool.query(`
      UPDATE submissions
      SET time_seconds = $1
      WHERE player_id = $2 AND challenge_id = $3 AND is_correct = true
    `, [seconds, playerId, challengeId]);

    res.json({ saved: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challenges/zone-stats — average solve time per zone
router.get('/zone-stats', auth, async (req, res) => {
  try {
    await pool.query(`
      ALTER TABLE submissions ADD COLUMN IF NOT EXISTS time_seconds INTEGER
    `);

    const result = await pool.query(`
      SELECT
        c.zone,
        COUNT(s.id) FILTER (WHERE s.is_correct)                          AS total_solved,
        COUNT(s.id) FILTER (WHERE NOT s.is_correct)                      AS total_fails,
        ROUND(AVG(s.time_seconds) FILTER (WHERE s.is_correct))           AS avg_time_seconds,
        MIN(s.time_seconds) FILTER (WHERE s.is_correct)                  AS best_time_seconds,
        ROUND(AVG(CASE WHEN s.is_correct THEN 1.0 ELSE 0 END) * 100)     AS success_rate
      FROM submissions s
      JOIN challenges c ON c.id = s.challenge_id
      WHERE s.player_id = $1
      GROUP BY c.zone
      ORDER BY c.zone
    `, [req.user.id]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
    // Compare flags — trim whitespace, case sensitive
    const submitted   = flag.trim();
    const correctFlag = challenge.flag.trim();
    const isCorrect   = submitted === correctFlag;

    console.log(`Flag check: "${submitted}" vs "${correctFlag}" → ${isCorrect}`);

    // Log submission
    await pool.query(
      `INSERT INTO submissions (player_id, challenge_id, submitted_flag, is_correct)
       VALUES ($1, $2, $3, $4)`,
      [playerId, challengeId, submitted, isCorrect]
    );

    if (!isCorrect) {
      return res.json({
        success: false,
        message: `❌ Wrong flag. Keep trying! 💪`
      });
    }

    // ── Correct flag ─────────────────────────────────────────────
    const pts         = challenge.base_points;
    const tokenReward = TOKEN_REWARDS[challenge.difficulty] || 10;

    // Update score + tokens in ONE query
    await pool.query(
      `UPDATE players
       SET total_score = total_score + $1,
           tokens      = tokens + $2
       WHERE id = $3`,
      [pts, tokenReward, playerId]
    );

    // Log token transaction
    await pool.query(
      `INSERT INTO token_transactions (player_id, amount, reason)
       VALUES ($1, $2, $3)`,
      [playerId, tokenReward, `Solved: ${challenge.title} (Diff ${challenge.difficulty})`]
    );

    // Update leaderboard cache
    try {
      await pool.query(
        `INSERT INTO leaderboard_cache
           (player_id, username, total_score, solved_count, last_updated)
         SELECT p.id, p.username, p.total_score,
           (SELECT COUNT(*) FROM submissions
            WHERE player_id=$1 AND is_correct=true),
           NOW()
         FROM players p WHERE p.id=$1
         ON CONFLICT (player_id) DO UPDATE SET
           total_score  = EXCLUDED.total_score,
           solved_count = EXCLUDED.solved_count,
           last_updated = NOW()`,
        [playerId]
      );
    } catch (lbErr) {
      console.error('Leaderboard update error:', lbErr.message);
    }

    // Emit real-time update
    try {
      req.app.get('io').emit('leaderboard_update');
    } catch { /* ignore */ }

    // Get AI recommendation
    let aiRecommendation = null;
    try {
      const gemini = require('../services/gemini');
      aiRecommendation = await gemini.getSuggestion(playerId);
    } catch { /* ignore */ }

    // Get updated player
    const playerRes = await pool.query(
      'SELECT tokens, total_score FROM players WHERE id=$1',
      [playerId]
    );

    return res.json({
      success:          true,
      points:           pts,
      tokensEarned:     tokenReward,
      newTokenBalance:  playerRes.rows[0]?.tokens,
      newScore:         playerRes.rows[0]?.total_score,
      message:          `🎉 Correct! +${pts} pts and +${tokenReward} 🪙 tokens!`,
      aiRecommendation,
    });

  } catch (err) {
    console.error('Submit error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/challenges/:id/hint
router.post('/:id/hint', auth, async (req, res) => {
  const playerId    = req.user.id;
  const challengeId = parseInt(req.params.id);
  const { level }   = req.body || {};  // optional: player can request specific level

  try {
    // Get challenge
    const cRes = await pool.query(
      'SELECT * FROM challenges WHERE id=$1',
      [challengeId]
    );
    if (!cRes.rows.length) {
      return res.status(404).json({ error: 'Challenge not found' });
    }
    const challenge = cRes.rows[0];

    // Get current hint level
    const sessionRes = await pool.query(
      'SELECT hint_level FROM ai_sessions WHERE player_id=$1 AND challenge_id=$2',
      [playerId, challengeId]
    );
    const currentLevel = sessionRes.rows[0]?.hint_level || 0;
    const nextLevel    = level ? parseInt(level) : currentLevel + 1;

    if (nextLevel > 3) {
      return res.status(400).json({ error: 'All 3 hints already used!' });
    }
    if (nextLevel <= currentLevel) {
      return res.status(400).json({ error: `Hint ${nextLevel} already unlocked!` });
    }

    // Cost per level
    const cost = HINT_COSTS[nextLevel] || 10;

    // Check balance
    const balRes = await pool.query(
      'SELECT tokens FROM players WHERE id=$1',
      [playerId]
    );
    const tokens = balRes.rows[0]?.tokens ?? 0;

    if (tokens < cost) {
      return res.status(400).json({
        error: `Not enough tokens! Need ${cost} 🪙 but you only have ${tokens} 🪙`
      });
    }

    // Deduct tokens BEFORE calling AI
    await pool.query(
      'UPDATE players SET tokens = tokens - $1 WHERE id=$2',
      [cost, playerId]
    );
    await pool.query(
      `INSERT INTO token_transactions (player_id, amount, reason)
       VALUES ($1, $2, $3)`,
      [playerId, -cost, `Hint ${nextLevel} for: ${challenge.title}`]
    );

    // Get AI hint from Gemini
    let hintText = '';
    try {
      const gemini = require('../services/gemini');
      const hintData = await gemini.getHint(playerId, challengeId, challenge);
      hintText = hintData.hint;
    } catch (geminiErr) {
      console.error('Gemini error:', geminiErr.message);
      // Fallback hints if Gemini fails
      const fallbacks = {
        1: {
          crypto:    'Think about classical encryption techniques used in ancient history.',
          web:       'Check the browser developer tools — there might be hidden data.',
          forensics: 'Digital files often contain more information than what is visible.',
          database:  'Try querying the database structure itself, not just the data.',
        },
        2: {
          crypto:    'Caesar cipher shifts letters by a fixed number. Try shifting by 3.',
          web:       'Open DevTools → Application tab → look at Cookies and Storage.',
          forensics: 'Use specialized tools like exiftool, Wireshark, or steghide.',
          database:  'SQL injection can be used to extract table names and structure.',
        },
        3: {
          crypto:    `The flag is CTF{caesar_3_shift}. Each letter shifted back by 3: K→H, h→e, o→l, o→l, r→o.`,
          web:       'Use browser DevTools → Application → Cookies. Look for a "flag" cookie.',
          forensics: 'Run: exiftool image.jpg and check the Comment field for the flag.',
          database:  "Run: SELECT name FROM sqlite_master WHERE type='table'; to list tables.",
        },
      };
      hintText = fallbacks[nextLevel]?.[challenge.zone]
        || `Hint ${nextLevel}: Research ${challenge.zone} techniques for CTF challenges.`;
    }

    // Save hint level
    try {
      await pool.query(
        `INSERT INTO ai_sessions (player_id, challenge_id, hint_level, last_updated)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (player_id, challenge_id)
         DO UPDATE SET hint_level = $3, last_updated = NOW()`,
        [playerId, challengeId, nextLevel]
      );
    } catch (sessionErr) {
      console.error('Session save error:', sessionErr.message);
    }

    // Get new balance
    const newBalRes = await pool.query(
      'SELECT tokens FROM players WHERE id=$1',
      [playerId]
    );

    return res.json({
      hint:            hintText,
      hintLevel:       nextLevel,
      maxLevel:        3,
      tokenCost:       cost,
      newTokenBalance: newBalRes.rows[0]?.tokens ?? 0,
    });

  } catch (err) {
    console.error('Hint error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;