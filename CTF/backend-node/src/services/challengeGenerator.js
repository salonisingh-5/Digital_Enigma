const { GoogleGenerativeAI } = require('@google/generative-ai');
const { Pool } = require('pg');
const cron = require('node-cron');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const pool  = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  database: process.env.DB_NAME     || 'postgres',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'ShreyaSharma@21.8',
  port:     5432,
});

const ZONES = ['crypto', 'web', 'forensics', 'database'];
const DIFFICULTIES = [1, 2, 3];

// ── Generate one challenge using Gemini ───────────────────────────────────────
async function generateChallenge(zone, difficulty) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const difficultyLabels = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
  const points = { 1: 100, 2: 200, 3: 300 };

  const zoneContexts = {
    crypto:    'cryptography techniques like Caesar cipher, Base64, XOR, ROT13, Vigenere, RSA basics',
    web:       'web vulnerabilities like SQL injection, XSS, CSRF, cookie manipulation, directory traversal',
    forensics: 'digital forensics like steganography, metadata analysis, file carving, network pcap analysis',
    database:  'database attacks like SQL injection, NoSQL injection, database enumeration',
  };

  const prompt = `You are a CTF challenge designer. Create ONE unique ${difficultyLabels[difficulty]} level ${zone} challenge.

Zone context: ${zoneContexts[zone]}

Requirements:
1. The challenge must be SOLVABLE by a student
2. The flag MUST be in format: CTF{something_meaningful_here}
3. The description must give enough context to solve it
4. Be creative and educational

Respond in JSON ONLY (no markdown):
{
  "title": "<creative challenge title, max 50 chars>",
  "description": "<clear challenge description with the cipher/encoded text or scenario, max 300 chars>",
  "flag": "CTF{<meaningful_flag_here>}",
  "hint1": "<very vague hint>",
  "hint2": "<moderate hint naming the technique>",
  "hint3": "<step by step solution hint, no flag>",
  "explanation": "<educational explanation of the concept, 2 sentences>"
}`;

  try {
    const result = await model.generateContent(prompt);
    let   text   = result.response.text().replace(/```json|```/g, '').trim();
    const data   = JSON.parse(text);

    // Validate flag format
    if (!data.flag.startsWith('CTF{') || !data.flag.endsWith('}')) {
      data.flag = `CTF{${zone}_${difficulty}_generated}`;
    }

    return {
      zone,
      difficulty,
      title:        data.title,
      description:  data.description,
      flag:         data.flag,
      base_points:  points[difficulty],
      token_cost:   difficulty * 10,
      hint1:        data.hint1,
      hint2:        data.hint2,
      hint3:        data.hint3,
      explanation:  data.explanation,
    };
  } catch (err) {
    console.error('Gemini challenge generation error:', err.message);
    // Fallback challenge if Gemini fails
    return {
      zone,
      difficulty,
      title:       `${zone} Challenge ${Date.now()}`,
      description: `Solve this ${zone} ${difficultyLabels[difficulty]} challenge.`,
      flag:        `CTF{${zone}_${difficulty}_${Date.now()}}`,
      base_points: points[difficulty],
      token_cost:  difficulty * 10,
    };
  }
}

// ── Save challenge to database ────────────────────────────────────────────────
async function saveChallengeToDb(challenge) {
  const result = await pool.query(
    `INSERT INTO ai_challenges
      (zone, title, description, flag, difficulty, base_points, token_cost, generated_at, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(), NOW() + INTERVAL '7 days')
     RETURNING id`,
    [
      challenge.zone,
      challenge.title,
      challenge.description,
      challenge.flag,
      challenge.difficulty,
      challenge.base_points,
      challenge.token_cost,
    ]
  );
  console.log(`✅ AI Challenge saved: ${challenge.title} (ID: ${result.rows[0].id})`);
  return result.rows[0].id;
}

// ── Generate weekly challenges (one per zone per difficulty) ──────────────────
async function generateWeeklyChallenges() {
  console.log('🤖 Generating weekly AI challenges...');

  // Expire old challenges
  await pool.query(
    `UPDATE ai_challenges SET is_active = false WHERE expires_at < NOW()`
  );

  const generated = [];

  for (const zone of ZONES) {
    for (const diff of DIFFICULTIES) {
      try {
        console.log(`  Generating ${zone} difficulty ${diff}...`);
        const challenge = await generateChallenge(zone, diff);
        const id = await saveChallengeToDb(challenge);
        generated.push({ id, ...challenge });

        // Wait 2 seconds between calls to avoid rate limiting
        await new Promise(r => setTimeout(r, 2000));
      } catch (err) {
        console.error(`  Failed ${zone} diff ${diff}:`, err.message);
      }
    }
  }

  console.log(`✅ Generated ${generated.length} AI challenges`);
  return generated;
}

// ── Generate a SINGLE challenge on demand ────────────────────────────────────
async function generateSingleChallenge(zone, difficulty) {
  const challenge = await generateChallenge(zone, difficulty);
  const id = await saveChallengeToDb(challenge);
  return { id, ...challenge };
}

// ── Start cron job — runs every Sunday at midnight ────────────────────────────
function startCronJob() {
  // Every Sunday at midnight: 0 0 * * 0
  // For testing every minute: * * * * *
  cron.schedule('0 0 * * 0', async () => {
    console.log('⏰ Cron: Weekly challenge generation started');
    await generateWeeklyChallenges();
  });
  console.log('✅ Challenge generator cron job started (weekly)');
}

module.exports = {
  generateWeeklyChallenges,
  generateSingleChallenge,
  startCronJob,
};