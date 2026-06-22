require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini() {
  console.log('🔑 API Key found:', process.env.GEMINI_API_KEY ? 'YES ✅' : 'NO ❌');
  console.log('🔑 Key starts with:', process.env.GEMINI_API_KEY?.substring(0, 10) + '...');

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  console.log('\n📡 Sending test message to Gemini...');

  try {
    const result = await model.generateContent('Say hello and tell me one CTF tip in 2 sentences.');
    const text   = result.response.text();
    console.log('\n✅ GEMINI RESPONSE:');
    console.log(text);
    console.log('\n🎉 API key is working perfectly!');
  } catch (err) {
    console.log('\n❌ ERROR:', err.message);
    if (err.message.includes('API_KEY_INVALID'))
      console.log('👉 Fix: Your API key is wrong. Copy it again from aistudio.google.com');
    if (err.message.includes('QUOTA_EXCEEDED'))
      console.log('👉 Fix: Rate limit hit. Wait 1 minute and try again.');
    if (err.message.includes('404'))
      console.log('👉 Fix: Model name wrong. Try gemini-1.5-flash instead of gemini-pro');
  }
}

testGemini();