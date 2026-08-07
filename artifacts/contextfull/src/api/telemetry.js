const { getDb } = require('../db/index');
const { pageViews, events } = require('../db/schema');

async function track(req, res) {
  try {
    const { type, path, locale, element, metadata, sessionId } = req.body;
    const db = getDb();
    if (!db) return res.json({ success: true });

    if (type === 'pageview') {
      await db.insert(pageViews).values({
        path: path || '/',
        locale: locale || 'en',
        referrer: req.headers.referer || null,
        userAgent: req.headers['user-agent'] || null,
        sessionId: sessionId || null,
      });
    } else {
      await db.insert(events).values({
        eventType: type || 'unknown',
        path: path || '/',
        element: element || null,
        metadata: metadata || null,
        sessionId: sessionId || null,
        locale: locale || 'en',
      });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Telemetry error:', err);
    res.json({ success: true });
  }
}

module.exports = { track };
