const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function listModels() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error('No API Key');
        return;
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        // There is no direct listModels on genAI in the node SDK sometimes depending on version
        // But we can try to fetch them or just try different model names
        console.log('Trying to find available models...');

        // We can't easily list models without the management API usually, but let's try gemini-pro which is very standard
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const result = await model.generateContent('Hi');
        console.log('gemini-pro works!');
    } catch (error) {
        console.error('gemini-pro failed:', error.message);

        try {
            const model = genAI.getGenerativeModel({ model: 'gemini-1.0-pro' });
            const result = await model.generateContent('Hi');
            console.log('gemini-1.0-pro works!');
        } catch (e2) {
            console.error('gemini-1.0-pro failed:', e2.message);
        }
    }
}

listModels();
