const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testGemini() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    console.log('Testing with API Key:', apiKey ? 'FOUND (Hidden)' : 'NOT FOUND');

    if (!apiKey) {
        console.error('No API Key found in .env');
        return;
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        // Use a model we know exists or try a common one
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        console.log('Sending request to Gemini...');
        const result = await model.generateContent('Say "Gemini is working!"');
        const response = await result.response;
        const text = response.text();
        console.log('SUCCESS! Response:', text);
    } catch (error) {
        console.error('FAILURE! Error details:');
        console.error('Message:', error.message);
        if (error.stack) console.error('Stack:', error.stack.split('\n')[0]);
    }
}

testGemini();
