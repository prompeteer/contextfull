const { pgTable, serial, text, varchar, timestamp, boolean, jsonb, integer } = require('drizzle-orm/pg-core');

const leads = pgTable('leads', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  company: varchar('company', { length: 255 }),
  companySize: varchar('company_size', { length: 50 }),
  interest: varchar('interest', { length: 100 }),
  message: text('message'),
  source: varchar('source', { length: 50 }).default('contact_form'),
  locale: varchar('locale', { length: 10 }).default('en'),
  referrer: text('referrer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

const consultations = pgTable('consultations', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  company: varchar('company', { length: 255 }),
  companySize: varchar('company_size', { length: 50 }),
  preferredTime: varchar('preferred_time', { length: 100 }),
  message: text('message'),
  status: varchar('status', { length: 20 }).default('pending'),
  locale: varchar('locale', { length: 10 }).default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

const subscribers = pgTable('subscribers', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  locale: varchar('locale', { length: 10 }).default('en'),
  source: varchar('source', { length: 50 }).default('footer'),
  confirmed: boolean('confirmed').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

const pageViews = pgTable('page_views', {
  id: serial('id').primaryKey(),
  path: varchar('path', { length: 500 }).notNull(),
  locale: varchar('locale', { length: 10 }),
  referrer: text('referrer'),
  userAgent: text('user_agent'),
  country: varchar('country', { length: 100 }),
  sessionId: varchar('session_id', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

const events = pgTable('events', {
  id: serial('id').primaryKey(),
  eventType: varchar('event_type', { length: 50 }).notNull(),
  path: varchar('path', { length: 500 }),
  element: varchar('element', { length: 255 }),
  metadata: jsonb('metadata'),
  sessionId: varchar('session_id', { length: 64 }),
  locale: varchar('locale', { length: 10 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

module.exports = { leads, consultations, subscribers, pageViews, events };
