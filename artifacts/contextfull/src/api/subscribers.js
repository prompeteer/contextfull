const { z } = require('zod');
const { getDb } = require('../db/index');
const { subscribers } = require('../db/schema');

const subscribeSchema = z.object({
  email: z.string().email().max(255),
  locale: z.string().max(10).optional(),
  source: z.string().max(50).optional(),
});

async function create(req, res) {
  try {
    const data = subscribeSchema.parse(req.body);
    const db = getDb();
    if (db) {
      await db.insert(subscribers).values({
        email: data.email,
        locale: data.locale || 'en',
        source: data.source || 'footer',
      }).onConflictDoNothing();
    }
    res.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid email address' });
    }
    console.error('Subscription error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { create };
