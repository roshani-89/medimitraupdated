const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testModels() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error('No API Key');
        return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const models = [
        'gemini-flash-latest',
        'gemini-pro-latest',
        'gemini-2.0-flash',
        'gemma-3-4b-it'
    ];

    for (const modelName of models) {
        console.log(`Testing model: ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent('Hi');
            const response = await result.response;
            console.log(`✅ SUCCESS with ${modelName}: ${response.text().substring(0, 30)}...`);
            return modelName;
        } catch (error) {
            console.error(`❌ FAILED with ${modelName}: ${error.message}`);
        }
    }
}

testModels();
