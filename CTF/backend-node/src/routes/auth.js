require('dotenv').config();
const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { Pool }= require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  database: process.env.DB_NAME     || 'postgres',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'ShreyaSharma@21.8',
  port:     5432,
});

// Test DB connection on startup
pool.query('SELECT NOW()')
  .then(() => console.log('✅ Database connected'))
  .catch(err => console.error('❌ Database error:', err.message));

// POST /api/auth/register
router.post('/register', async (req, res) => {
  console.log('Register attempt:', req.body?.username);
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  if (username.trim().length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO players (username, password_hash, tokens, total_score)
       VALUES ($1, $2, 100, 0)
       RETURNING id, username, tokens, total_score`,
      [username.trim(), hash]
    );
    const player = result.rows[0];
    const token  = jwt.sign(
      { id: player.id, username: player.username },
      process.env.JWT_SECRET || 'fallback_secret_key',
      { expiresIn: '7d' }
    );
    console.log('✅ Registered:', player.username);
    res.json({ token, player });
  } catch (err) {
    console.error('Register error:', err.message);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Username already taken. Try another.' });
    }
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  console.log('Login attempt:', req.body?.username);
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const result = await pool.query(
      'SELECT * FROM players WHERE username = $1',
      [username.trim()]
    );
    if (!result.rows.length) {
      return res.status(401).json({ error: 'Username not found. Please register first.' });
    }
    const player = result.rows[0];
    const valid  = await bcrypt.compare(password, player.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Wrong password.' });
    }
    const token = jwt.sign(
      { id: player.id, username: player.username },
      process.env.JWT_SECRET || 'fallback_secret_key',
      { expiresIn: '7d' }
    );
    console.log('✅ Logged in:', player.username);
    res.json({
      token,
      player: {
        id:          player.id,
        username:    player.username,
        tokens:      player.tokens,
        total_score: player.total_score,
      }
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

module.exports = router;