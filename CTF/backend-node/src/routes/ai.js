const router = require('express').Router();
const gemini = require('../services/gemini');
const auth   = require('../middleware/auth');

// POST /api/ai/chat
router.post('/chat', auth, async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }
    const result = await gemini.chat(req.user.id, message.trim());
    res.json(result);
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({ error: 'AI chat failed: ' + err.message });
  }
});

// GET /api/ai/suggestion
router.get('/suggestion', auth, async (req, res) => {
  try {
    const result = await gemini.getSuggestion(req.user.id);
    res.json(result);
  } catch (err) {
    console.error('Suggestion error:', err.message);
    res.status(500).json({ error: 'Suggestion failed: ' + err.message });
  }
});

// GET /api/ai/weakness
router.get('/weakness', auth, async (req, res) => {
  try {
    const result = await gemini.getWeaknessAnalysis(req.user.id);
    res.json(result);
  } catch (err) {
    console.error('Weakness error:', err.message);
    res.status(500).json({ error: 'Weakness analysis failed: ' + err.message });
  }
});

// GET /api/ai/summary
router.get('/summary', auth, async (req, res) => {
  try {
    const result = await gemini.getPerformanceSummary(req.user.id);
    res.json(result);
  } catch (err) {
    console.error('Summary error:', err.message);
    res.status(500).json({ error: 'Summary failed: ' + err.message });
  }
});

module.exports = router;