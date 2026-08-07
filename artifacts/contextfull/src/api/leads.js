const { z } = require('zod');
const { getDb } = require('../db/index');
const { leads, consultations } = require('../db/schema');

const leadSchema = z.object({
  name: z.string().min(2).max(255),
  email: z.string().email().max(255),
  company: z.string().max(255).optional(),
  companySize: z.string().max(50).optional(),
  interest: z.string().max(100).optional(),
  message: z.string().max(5000).optional(),
  locale: z.string().max(10).optional(),
});

const consultationSchema = z.object({
  name: z.string().min(2).max(255),
  email: z.string().email().max(255),
  company: z.string().max(255).optional(),
  companySize: z.string().max(50).optional(),
  preferredTime: z.string().max(100).optional(),
  message: z.string().max(5000).optional(),
  locale: z.string().max(10).optional(),
});

async function create(req, res) {
  try {
    const data = leadSchema.parse(req.body);
    const db = getDb();
    if (db) {
      await db.insert(leads).values({
        ...data,
        source: 'contact_form',
        referrer: req.headers.referer || null,
      });
    }
    res.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: err.errors });
    }
    console.error('Lead creation error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function createConsultation(req, res) {
  try {
    const data = consultationSchema.parse(req.body);
    const db = getDb();
    if (db) {
      await db.insert(consultations).values({
        ...data,
        status: 'pending',
      });
    }
    res.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: err.errors });
    }
    console.error('Consultation creation error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { create, createConsultation };
