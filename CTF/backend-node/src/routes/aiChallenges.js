const router  = require('express').Router();
const { Pool }= require('pg');
const auth    = require('../middleware/auth');
const generator = require('../services/challengeGenerator');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  database: process.env.DB_NAME     || 'ctf_platform',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  port:     5432,
});

// GET /api/ai-challenges — get all active AI challenges
router.get('/', auth, async (req, res) => {
  try {
    const { zone } = req.query;
    const q = zone
      ? `SELECT * FROM ai_challenges WHERE is_active=true AND zone=$1 AND expires_at > NOW() ORDER BY difficulty`
      : `SELECT * FROM ai_challenges WHERE is_active=true AND expires_at > NOW() ORDER BY zone, difficulty`;
    const result = await pool.query(q, zone ? [zone] : []);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai-challenges/generate — manually trigger generation
router.post('/generate', auth, async (req, res) => {
  try {
    const { zone, difficulty } = req.body;
    if (!zone || !difficulty) {
      return res.status(400).json({ error: 'zone and difficulty required' });
    }
    console.log(`Generating ${zone} difficulty ${difficulty} challenge...`);
    const challenge = await generator.generateSingleChallenge(zone, parseInt(difficulty));
    res.json({ success: true, challenge });
  } catch (err) {
    console.error('Generation error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai-challenges/generate-all — generate full weekly set
router.post('/generate-all', auth, async (req, res) => {
  try {
    console.log('Generating all weekly challenges...');
    const challenges = await generator.generateWeeklyChallenges();
    res.json({ success: true, count: challenges.length, challenges });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai-challenges/:id/submit — submit flag for AI challenge
router.post('/:id/submit', auth, async (req, res) => {
  const { flag }       = req.body || {};
  const playerId       = req.user.id;
  const challengeId    = parseInt(req.params.id);

  if (!flag) return res.status(400).json({ error: 'Flag required' });

  try {
    const cRes = await pool.query(
      'SELECT * FROM ai_challenges WHERE id=$1 AND is_active=true',
      [challengeId]
    );
    if (!cRes.rows.length) return res.status(404).json({ error: 'Challenge not found' });
    const challenge = cRes.rows[0];

    const isCorrect = flag.trim() === challenge.flag.trim();
    console.log(`AI Flag check: "${flag.trim()}" vs "${challenge.flag.trim()}" = ${isCorrect}`);

    if (isCorrect) {
      // Award points and tokens
      const TOKEN_REWARDS = { 1: 10, 2: 25, 3: 50 };
      const tokenReward = TOKEN_REWARDS[challenge.difficulty] || 15;

      await pool.query(
        'UPDATE players SET total_score=total_score+$1, tokens=tokens+$2 WHERE id=$3',
        [challenge.base_points, tokenReward, playerId]
      );

      await pool.query(
        'INSERT INTO token_transactions (player_id, amount, reason) VALUES ($1,$2,$3)',
        [playerId, tokenReward, `AI Challenge: ${challenge.title}`]
      );

      return res.json({
        success:      true,
        points:       challenge.base_points,
        tokensEarned: tokenReward,
        message:      `🎉 Correct! +${challenge.base_points} pts +${tokenReward} 🪙`,
        explanation:  challenge.explanation,
      });
    }

    res.json({ success: false, message: '❌ Wrong flag. Keep trying! 💪' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;