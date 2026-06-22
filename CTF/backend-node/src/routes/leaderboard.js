const router = require('express').Router();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST, database: process.env.DB_NAME,
  user: process.env.DB_USER, password: process.env.DB_PASSWORD,
});

router.get('/', async (req, res) => {
  const result = await pool.query(`
    SELECT username, total_score, solved_count, last_updated
    FROM leaderboard_cache
    ORDER BY total_score DESC
    LIMIT 20
  `);
  res.json(result.rows);
});

module.exports = router;