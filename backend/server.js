const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const cron = require('node-cron');
const Groq = require('groq-sdk');
const Product = require('./models/Product');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.path}`);
  next();
});

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/medimitra', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// Cron job to remove expired products daily at midnight
cron.schedule('0 0 * * *', async () => {
  try {
    console.log('🗑️ Running daily expired products cleanup...');
    const result = await Product.deleteMany({ expiryDate: { $lt: new Date() } });
    console.log(`✅ Deleted ${result.deletedCount} expired products`);
  } catch (error) {
    console.error('❌ Error during expired products cleanup:', error);
  }
});

// ─── Groq AI Setup ─────────────────────────────────────────────────────────
let groqClient = null;

if (!process.env.GROQ_API_KEY) {
  console.error('\n❌ CRITICAL: GROQ_API_KEY not found in .env!');
  console.error('   Get a free key at https://console.groq.com\n');
} else {
  groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  console.log('✅ Groq AI (llama-3.3-70b-versatile) initialised');
}
// ───────────────────────────────────────────────────────────────────────────

// Chatbot test endpoint
app.get('/api/chatbot/test', (req, res) => {
  res.json({
    message: groqClient ? '✅ Chatbot core is active' : '⚠️ Chatbot core is offline',
    apiKeyConfigured: !!process.env.GROQ_API_KEY,
    ready: !!groqClient,
    activeModel: groqClient ? 'llama-3.3-70b-versatile (Groq)' : 'none',
    timestamp: new Date().toISOString()
  });
});

// Chatbot ask endpoint
app.post('/api/chatbot/ask', async (req, res) => {
  const { message, conversationHistory } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required', response: 'Please provide a message.' });
  }

  console.log(`\n📩 Chatbot message: "${message.substring(0, 60)}"`);

  // Emergency check
  const emergencyPhrases = [
    'chest pain', 'heart attack', 'stroke', 'unconscious',
    'severe bleeding', 'breathing difficulty', "can't breathe"
  ];
  if (emergencyPhrases.some(p => message.toLowerCase().includes(p))) {
    console.log('🚨 Emergency detected');
    return res.json({
      response: '🚨 EMERGENCY! This needs immediate medical attention. Please call emergency services (108 / 112) right now!',
      isEmergency: true,
      success: true
    });
  }

  if (!groqClient) {
    return res.status(503).json({
      error: 'AI service unavailable',
      response: '⚠️ I am currently in offline mode. How can I help you with orders or payments?',
      isOffline: true,
      success: false
    });
  }

  try {
    // Build messages array for Groq chat format
    const systemPrompt =
      'You are MediMitra, a helpful and friendly AI health assistant. ' +
      'Provide concise, accurate health information. ' +
      'Always recommend consulting a qualified doctor for serious or urgent concerns. ' +
      'Keep responses clear, professional, and under 150 words unless more detail is truly needed.';

    const chatMessages = [{ role: 'system', content: systemPrompt }];

    // Add conversation history (last 6 messages)
    if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      conversationHistory.slice(-6).forEach(msg => {
        chatMessages.push({
          role: msg.sender === 'user' ? 'user' : 'assistant',
          content: msg.text
        });
      });
    }

    // Add current message
    chatMessages.push({ role: 'user', content: message });

    const completion = await groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: chatMessages,
      max_tokens: 512,
      temperature: 0.7,
    });

    const aiResponse = completion.choices[0].message.content;
    console.log('✅ AI response generated');

    return res.json({ response: aiResponse, success: true, model: 'llama-3.3-70b-versatile' });

  } catch (error) {
    console.error('❌ Groq API error:', error.message);

    // Friendly fallback
    let fallback =
      "I'm having trouble reaching my AI core right now. " +
      "I can still help with general questions about orders and payments — what would you like to know?";

    if (message.toLowerCase().includes('order')) {
      fallback = "You can track your orders in the 'My Orders' section of your profile.";
    } else if (message.toLowerCase().includes('payment')) {
      fallback = "We support Razorpay (cards, UPI) and Cash on Delivery.";
    }

    return res.json({ response: fallback, success: true, isFallback: true, error: error.message });
  }
});

console.log('✅ Chatbot routes registered');

// Other routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/payment', require('./routes/payment'));
console.log('✅ All API routes registered');

// Root
app.get('/', (req, res) => {
  res.json({ message: '✅ MediMitra Backend', status: 'running', chatbotReady: !!groqClient, port: PORT });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err.message);
  res.status(500).json({ error: 'Server error', message: err.message });
});

// Start
app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('✅ MediMitra Backend Server Started');
  console.log('='.repeat(60));
  console.log(`🌐 Server:       http://localhost:${PORT}`);
  console.log(`🤖 Chatbot Test: http://localhost:${PORT}/api/chatbot/test`);
  console.log(`📊 AI Status:    ${groqClient ? 'Groq Ready ✅' : 'Not Configured ❌'}`);
  console.log('='.repeat(60) + '\n');
});