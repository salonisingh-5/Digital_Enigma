require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testHintSystem() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const challenge = {
    zone:        'crypto',
    title:       'Caesar Secret',
    description: 'Decrypt this: Khoor, Zruog!',
    difficulty:  1,
  };

  console.log('🧪 Testing hint generation for:', challenge.title);
  console.log('─'.repeat(50));

  for (let level = 1; level <= 3; level++) {
    const directives = [
      'Give a very vague conceptual nudge. Do NOT name the technique.',
      'Name the technique but not the exact steps.',
      'Give a detailed walkthrough without revealing the flag.',
    ];

    const prompt = `
You are an expert CTF mentor AI.
Challenge zone: ${challenge.zone}
Challenge title: ${challenge.title}
Description: ${challenge.description}
Difficulty: ${challenge.difficulty}/3
Hint level: ${level}/3
Directive: ${directives[level - 1]}
Rules: NEVER reveal the flag. Keep under 80 words. Be encouraging.
    `;

    try {
      const result = await model.generateContent(prompt);
      const hint   = result.response.text();
      console.log(`\n💡 HINT LEVEL ${level}:`);
      console.log(hint);
      console.log('─'.repeat(50));
    } catch (err) {
      console.log(`❌ Hint ${level} failed:`, err.message);
    }

    // Wait 1 second between requests (rate limit protection)
    await new Promise(r => setTimeout(r, 1000));
  }

  console.log('\n✅ Hint system test complete!');
}

testHintSystem();