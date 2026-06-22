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

// GET /api/tokens/balance
router.get('/balance', auth, async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT tokens FROM players WHERE id=$1',
      [req.user.id]
    );
    res.json({ tokens: r.rows[0]?.tokens ?? 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/daily
router.post('/daily', auth, async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT tokens, last_daily_claim FROM players WHERE id=$1',
      [req.user.id]
    );

    if (!r.rows.length) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const player    = r.rows[0];
    const now       = new Date();
    const lastClaim = player.last_daily_claim
      ? new Date(player.last_daily_claim)
      : null;

    // Check if already claimed today
    if (lastClaim) {
      const diffMs    = now - lastClaim;
      const diffHours = diffMs / (1000 * 60 * 60);

      if (diffHours < 24) {
        const hoursLeft   = Math.ceil(24 - diffHours);
        const minutesLeft = Math.ceil((24 * 60) - (diffMs / 60000));
        return res.json({
          success:    false,
          message:    `Already claimed! Come back in ${hoursLeft} hour${hoursLeft !== 1 ? 's' : ''}.`,
          tokens:     player.tokens,
          hoursLeft,
          minutesLeft,
        });
      }
    }

    // Award 100 tokens
    const updated = await pool.query(
      `UPDATE players
       SET tokens = tokens + 100, last_daily_claim = NOW()
       WHERE id = $1
       RETURNING tokens`,
      [req.user.id]
    );

    // Log it
    await pool.query(
      `INSERT INTO token_transactions (player_id, amount, reason)
       VALUES ($1, 100, 'Daily login bonus')`,
      [req.user.id]
    );

    res.json({
      success: true,
      message: '🎉 Daily bonus claimed! +100 🪙 tokens added!',
      tokens:  updated.rows[0].tokens,
    });

  } catch (err) {
    console.error('Daily bonus error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tokens/history
router.get('/history', auth, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT amount, reason, created_at
       FROM token_transactions
       WHERE player_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [req.user.id]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;