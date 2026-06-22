require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testDifficulty() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  // Simulate a player with some stats
  const playerStats = {
    total_score:  300,
    solves:       3,
    fails:        7,
    success_rate: '30%',
  };

  const prompt = `
You are an adaptive CTF platform AI engine.
Respond in JSON ONLY. No markdown, no explanation.

Player stats:
- Total score: ${playerStats.total_score}
- Challenges solved: ${playerStats.solves}
- Wrong submissions: ${playerStats.fails}
- Success rate: ${playerStats.success_rate}

Return exactly this JSON:
{
  "recommendedDifficulty": <1, 2, or 3>,
  "pointMultiplier": <0.8 to 1.5>,
  "message": "<motivational message under 30 words>",
  "suggestedZone": "<crypto|web|forensics|database>"
}
  `;

  try {
    const result = await model.generateContent(prompt);
    let   text   = result.response.text().replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(text);
    console.log('✅ Difficulty Adjustment Response:');
    console.log(JSON.stringify(parsed, null, 2));
  } catch (err) {
    console.log('❌ Error:', err.message);
  }
}

testDifficulty();