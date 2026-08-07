require('dotenv/config');
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const { languages, languageMap, localeCodes } = require('./src/i18n/languages');
const { getTranslations } = require('./src/i18n/index');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(compression());
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1y',
  etag: true,
}));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

function detectLocale(req) {
  if (req.params.locale && localeCodes.includes(req.params.locale)) {
    return req.params.locale;
  }
  const acceptLang = req.headers['accept-language'];
  if (acceptLang) {
    const preferred = acceptLang.split(',').map(l => l.split(';')[0].trim());
    for (const lang of preferred) {
      if (localeCodes.includes(lang)) return lang;
      const base = lang.split('-')[0];
      if (localeCodes.includes(base)) return base;
    }
  }
  return 'en';
}

function buildHreflangTags(currentPath) {
  return localeCodes.map(code => {
    const href = code === 'en' ? currentPath : `/${code}${currentPath}`;
    return `<link rel="alternate" hreflang="${code}" href="https://contextfull.ai${href}" />`;
  }).join('\n    ');
}

function buildStructuredData(locale, page) {
  const t = getTranslations(locale);
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Contextfull',
    url: 'https://contextfull.ai',
    logo: 'https://contextfull.ai/images/logo.svg',
    description: t.meta_description,
    sameAs: [],
    foundingDate: '2024',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      url: 'https://contextfull.ai/contact',
    },
    offers: [
      {
        '@type': 'Offer',
        name: 'Prompeteer',
        description: t.product_prompeteer_desc,
        url: 'https://prompeteer.ai',
      },
      {
        '@type': 'Offer',
        name: 'Zero Slop',
        description: t.product_zeroslop_desc,
        url: 'https://contextfull.ai/zero-slop',
      },
      {
        '@type': 'Offer',
        name: 'Meridian',
        description: t.product_meridian_desc,
        url: 'https://contextfull.ai/contact',
      },
    ],
  };

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Contextfull',
    url: 'https://contextfull.ai',
    inLanguage: locale,
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://contextfull.ai/search?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  const schemas = [org, website];

  if (page === 'home') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: 'Contextfull',
      description: t.meta_description,
      url: 'https://contextfull.ai',
      priceRange: '$$$$',
      serviceType: 'AI Transformation Consulting',
      areaServed: 'Worldwide',
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'AI Services',
        itemListElement: [
          {
            '@type': 'OfferCatalog',
            name: 'Prompeteer',
            description: t.product_prompeteer_tagline,
          },
          {
            '@type': 'OfferCatalog',
            name: 'Zero Slop',
            description: t.product_zeroslop_tagline,
          },
          {
            '@type': 'OfferCatalog',
            name: 'Meridian',
            description: t.product_meridian_tagline,
          },
          {
            '@type': 'OfferCatalog',
            name: 'Signal',
            description: t.product_signal_tagline,
          },
        ],
      },
    });
  }

  return schemas.map(s => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n    ');
}

function getLocalePrefix(locale) {
  return locale === 'en' ? '' : locale + '/';
}

function renderPage(req, res, view, pageData = {}) {
  const locale = detectLocale(req);
  const t = getTranslations(locale);
  const lang = languageMap[locale] || languageMap.en;
  const currentPath = req.path.replace(`/${locale}`, '') || '/';
  const lp = getLocalePrefix(locale);

  const data = {
    t,
    locale,
    lang,
    lp,
    languages,
    localeCodes,
    currentPath,
    hreflangTags: buildHreflangTags(currentPath),
    structuredData: buildStructuredData(locale, view === 'index' ? 'home' : view),
    canonicalUrl: `https://contextfull.ai${locale === 'en' ? currentPath : `/${locale}${currentPath}`}`,
    ...pageData,
  };

  app.render(view, data, (err, bodyHtml) => {
    if (err) {
      console.error('Render error:', err);
      return res.status(500).send('Server error');
    }
    res.render('layout', { ...data, body: bodyHtml });
  });
}

// Home
app.get('/', (req, res) => renderPage(req, res, 'index'));
app.get('/:locale', (req, res, next) => {
  if (!localeCodes.includes(req.params.locale)) return next();
  renderPage(req, res, 'index');
});

// About
app.get('/about', (req, res) => renderPage(req, res, 'about'));
app.get('/:locale/about', (req, res, next) => {
  if (!localeCodes.includes(req.params.locale)) return next();
  renderPage(req, res, 'about');
});

// Contact
app.get('/contact', (req, res) => renderPage(req, res, 'contact'));
app.get('/:locale/contact', (req, res, next) => {
  if (!localeCodes.includes(req.params.locale)) return next();
  renderPage(req, res, 'contact');
});

// Zero Slop
app.get('/zero-slop', (req, res) => {
  const t = getTranslations(detectLocale(req));
  renderPage(req, res, 'zero-slop', { pageTitle: t.zs_meta_title, pageDescription: t.zs_meta_description });
});
app.get('/:locale/zero-slop', (req, res, next) => {
  if (!localeCodes.includes(req.params.locale)) return next();
  const t = getTranslations(detectLocale(req));
  renderPage(req, res, 'zero-slop', { pageTitle: t.zs_meta_title, pageDescription: t.zs_meta_description });
});

// Legal pages
['privacy', 'terms', 'cookies'].forEach(page => {
  app.get(`/${page}`, (req, res) => renderPage(req, res, page));
  app.get(`/:locale/${page}`, (req, res, next) => {
    if (!localeCodes.includes(req.params.locale)) return next();
    renderPage(req, res, page);
  });
});

// API routes
const leadsApi = require('./src/api/leads');
const subscribersApi = require('./src/api/subscribers');
const telemetryApi = require('./src/api/telemetry');

app.post('/api/leads', apiLimiter, leadsApi.create);
app.post('/api/consultations', apiLimiter, leadsApi.createConsultation);
app.post('/api/subscribe', apiLimiter, subscribersApi.create);
app.post('/api/telemetry', telemetryApi.track);

// Sitemap
app.get('/sitemap.xml', (req, res) => {
  const pages = ['', '/about', '/contact', '/zero-slop'];
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';

  for (const page of pages) {
    for (const code of localeCodes) {
      const loc = code === 'en' ? page || '/' : `/${code}${page}`;
      xml += '  <url>\n';
      xml += `    <loc>https://contextfull.ai${loc}</loc>\n`;
      xml += '    <changefreq>weekly</changefreq>\n';
      xml += `    <priority>${page === '' ? '1.0' : '0.8'}</priority>\n`;
      for (const altCode of localeCodes) {
        const altLoc = altCode === 'en' ? page || '/' : `/${altCode}${page}`;
        xml += `    <xhtml:link rel="alternate" hreflang="${altCode}" href="https://contextfull.ai${altLoc}" />\n`;
      }
      xml += '  </url>\n';
    }
  }

  xml += '</urlset>';
  res.type('application/xml').send(xml);
});

// Robots.txt
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n\nSitemap: https://contextfull.ai/sitemap.xml\n`
  );
});

// 404
app.use((req, res) => {
  const locale = detectLocale(req);
  const t = getTranslations(locale);
  res.status(404).render('layout', {
    t,
    locale,
    lang: languageMap[locale] || languageMap.en,
    languages,
    localeCodes,
    currentPath: req.path,
    hreflangTags: '',
    structuredData: '',
    canonicalUrl: `https://contextfull.ai${req.path}`,
    body: '<div style="text-align:center;padding:8rem 2rem;"><h1 style="font-size:4rem;font-weight:500;letter-spacing:-0.03em;">404</h1><p style="color:var(--iron);margin-top:1rem;">Page not found</p><a href="/" style="display:inline-block;margin-top:2rem;padding:0.75rem 2rem;background:var(--carbon);color:var(--bone);text-decoration:none;">Return home</a></div>',
  });
});

app.listen(PORT, () => {
  console.log(`Contextfull running on port ${PORT}`);
});
