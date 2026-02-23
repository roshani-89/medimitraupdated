const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testGemini() {
    // Use the correct key name — same priority order as server.js
    const apiKey =
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_API_KEY ||
        process.env.OPENAI_API_KEY;

    if (!apiKey) {
        console.error('❌ No API key found. Set GEMINI_API_KEY in your .env file.');
        process.exit(1);
    }

    console.log('✅ Using API Key:', apiKey.substring(0, 10) + '...');

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

        console.log('📡 Sending prompt to gemini-2.0-flash...');
        const result = await model.generateContent('Hello, are you working?');
        const text = result.response.text();
        console.log('✅ Response:', text);
    } catch (error) {
        console.error('❌ Gemini Error:', error.message);
    }
}

testGemini();