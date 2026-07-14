require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors({ origin: '*' }));
app.use(express.json());
app.set('io', io);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Routes — load each one safely
function loadRoute(path) {
  try {
    return require(path);
  } catch (err) {
    console.error('Failed to load route:', path, err.message);
    const router = require('express').Router();
    router.all('*', (req, res) => res.status(503).json({ error: 'Route not available: ' + path }));
    return router;
  }
}

app.use('/api/auth',          loadRoute('./routes/auth'));
app.use('/api/challenges',    loadRoute('./routes/challenges'));
app.use('/api/leaderboard',   loadRoute('./routes/leaderboard'));
app.use('/api/tokens',        loadRoute('./routes/tokens'));
app.use('/api/ai',            loadRoute('./routes/ai'));
app.use('/api/ai-challenges', loadRoute('./routes/aiChallenges'));

// Badges route — load safely since it exports {router, checkAndAwardBadges}
try {
  const badgesModule = require('./routes/badges');
  const badgesRouter = badgesModule.router || badgesModule;
  app.use('/api/badges', badgesRouter);
  console.log('✅ Badges route loaded');
} catch (err) {
  console.warn('⚠️  Badges route not available:', err.message);
  app.use('/api/badges', (req, res) => res.status(503).json({ error: 'Badges not available yet' }));
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found: ' + req.method + ' ' + req.url });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(500).json({ error: err.message });
});

// Socket.IO
io.on('connection', socket => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client left:', socket.id));
});

// Cron job — load safely
try {
  const { startCronJob } = require('./services/challengeGenerator');
  startCronJob();
  console.log('✅ Cron job started');
} catch (err) {
  console.warn('⚠️  Cron job not available:', err.message);
}

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log('✅ Server running on http://localhost:' + PORT);
  console.log('✅ Health check: http://localhost:' + PORT + '/health');
});