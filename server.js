require('dotenv').config();

const express = require('express');
const fs = require('fs');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const PORT = process.env.PORT || 3000;

const systemPrompt = fs.readFileSync(path.join(__dirname, 'system-prompt.md'), 'utf-8');
const knowledge = fs.readFileSync(path.join(__dirname, 'knowledge.md'), 'utf-8');
const fullSystemPrompt = `${systemPrompt}\n\n# Reference Knowledge\n\n${knowledge}`;

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Request body must include a non-empty "messages" array.' });
  }

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: fullSystemPrompt,
      messages,
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    res.json({ reply: textBlock ? textBlock.text : '' });
  } catch (err) {
    console.error('Anthropic API error:', err);
    res.status(500).json({ error: 'Something went wrong talking to Claude.' });
  }
});

// Only listen on a port when run directly (local dev / `npm start`).
// On Vercel, the module is imported and invoked as a serverless function instead.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Chat agent running at http://localhost:${PORT}`);
  });
}

module.exports = app;
