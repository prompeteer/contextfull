(function() {
  'use strict';

  var sessionId = 'cf_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

  // ── NAV SCROLL ──
  var navbar = document.getElementById('navbar');
  var lastScroll = 0;
  window.addEventListener('scroll', function() {
    var y = window.scrollY;
    if (navbar) navbar.classList.toggle('scrolled', y > 50);
    lastScroll = y;
  }, { passive: true });

  // ── MOBILE MENU ──
  var toggle = document.getElementById('mobileToggle');
  var menu = document.getElementById('mobileMenu');
  if (toggle && menu) {
    toggle.addEventListener('click', function() {
      var open = menu.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    menu.querySelectorAll('a').forEach(function(a) {
      a.addEventListener('click', function() {
        menu.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // ── INTERSECTION OBSERVER (FADE-IN) ──
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.fade-in, .slide-in-left, .section-rule').forEach(function(el) {
    observer.observe(el);
  });

  // ── COUNT-UP ANIMATION ──
  var countObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        animateCount(e.target);
        countObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.count-up').forEach(function(el) {
    countObserver.observe(el);
  });

  // ── STAT NUMBER AUTO-COUNT ──
  document.querySelectorAll('.stat-number').forEach(function(el) {
    var text = el.textContent.trim();
    var match = text.match(/^([^0-9]*)(\d+)(.*)$/);
    if (match) {
      el.setAttribute('data-prefix', match[1]);
      el.setAttribute('data-target', match[2]);
      el.setAttribute('data-suffix', match[3]);
      el.textContent = match[1] + '0' + match[3];
      countObserver.observe(el);
    }
  });

  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-target'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    var prefix = el.getAttribute('data-prefix') || '';
    var duration = 1500;
    var start = performance.now();

    function tick(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.round(eased * target);
      el.textContent = prefix + current.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ── LANGUAGE SWITCH ──
  window.switchLanguage = function(code) {
    var path = window.CF_PATH || '/';
    if (code === 'en') {
      window.location.href = path;
    } else {
      window.location.href = '/' + code + (path === '/' ? '' : path);
    }
  };

  // ── COOKIE CONSENT ──
  var banner = document.getElementById('cookieBanner');
  var consent = localStorage.getItem('cf_cookie_consent');

  if (!consent && banner) {
    setTimeout(function() { banner.classList.add('visible'); }, 1500);
  } else if (consent === 'accepted') {
    loadGA();
  }

  window.acceptCookies = function() {
    localStorage.setItem('cf_cookie_consent', 'accepted');
    if (banner) banner.classList.remove('visible');
    loadGA();
    trackEvent('cookie_consent', 'accept');
  };

  window.rejectCookies = function() {
    localStorage.setItem('cf_cookie_consent', 'rejected');
    if (banner) banner.classList.remove('visible');
    trackEvent('cookie_consent', 'reject');
  };

  // ── TELEMETRY ──
  function trackEvent(type, element, metadata) {
    try {
      fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: type,
          path: window.location.pathname,
          locale: window.CF_LOCALE || 'en',
          element: element || null,
          metadata: metadata || null,
          sessionId: sessionId,
        }),
      }).catch(function() {});
    } catch (e) {}
  }

  // Page view
  trackEvent('pageview');

  // Scroll depth tracking
  var scrollThresholds = [25, 50, 75, 100];
  var trackedDepths = {};
  window.addEventListener('scroll', function() {
    var scrollPercent = Math.round((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100);
    scrollThresholds.forEach(function(t) {
      if (scrollPercent >= t && !trackedDepths[t]) {
        trackedDepths[t] = true;
        trackEvent('scroll_depth', null, { depth: t });
      }
    });
  }, { passive: true });

  // CTA click tracking
  document.querySelectorAll('.btn, .product-link, .nav-cta, .mobile-cta').forEach(function(el) {
    el.addEventListener('click', function() {
      trackEvent('cta_click', el.textContent.trim().substring(0, 50), {
        section: closestSection(el),
        href: el.getAttribute('href'),
      });
    });
  });

  function closestSection(el) {
    var section = el.closest('section');
    return section ? (section.id || 'unknown') : 'unknown';
  }

  // ── FORMS ──
  window.submitContact = function(e) {
    e.preventDefault();
    var form = document.getElementById('contactForm');
    var btn = document.getElementById('contactSubmit');
    var success = document.getElementById('contactSuccess');
    if (!form || !btn) return false;

    var data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      company: form.company.value.trim(),
      companySize: form.companySize.value,
      interest: form.interest.value,
      message: form.message.value.trim(),
      locale: window.CF_LOCALE || 'en',
    };

    if (!data.name || data.name.length < 2) {
      showError('nameError');
      return false;
    }
    if (!data.email || !data.email.includes('@')) {
      showError('emailError');
      return false;
    }

    btn.disabled = true;
    btn.textContent = btn.getAttribute('data-submitting') || 'Sending...';

    fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    .then(function(r) { return r.json(); })
    .then(function(res) {
      if (res.success) {
        form.style.display = 'none';
        if (success) success.style.display = 'block';
        trackEvent('form_submit', 'contact_form', { interest: data.interest });
        showToast('Message sent!', 'success');
      } else {
        throw new Error(res.error || 'Error');
      }
    })
    .catch(function() {
      btn.disabled = false;
      btn.textContent = data.locale === 'en' ? 'Send message' : btn.textContent;
      showToast('Something went wrong. Please try again.', 'error');
    });

    return false;
  };

  window.submitSignal = function(e) {
    e.preventDefault();
    var form = document.getElementById('signalForm');
    if (!form) return false;

    var email = form.email.value.trim();
    if (!email || !email.includes('@')) return false;

    var btn = form.querySelector('button');
    var originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '...';

    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email,
        locale: window.CF_LOCALE || 'en',
        source: 'cta_section',
      }),
    })
    .then(function(r) { return r.json(); })
    .then(function(res) {
      if (res.success) {
        form.innerHTML = '<p style="color:var(--carbon);font-size:0.875rem;text-align:center;padding:0.5rem 0;">✓ Subscribed</p>';
        trackEvent('form_submit', 'signal_subscribe');
      } else {
        throw new Error();
      }
    })
    .catch(function() {
      btn.disabled = false;
      btn.textContent = originalText;
    });

    return false;
  };

  function showError(id) {
    var el = document.getElementById(id);
    if (el) { el.style.display = 'block'; setTimeout(function() { el.style.display = 'none'; }, 3000); }
  }

  function showToast(msg, type) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = 'toast toast-' + type + ' visible';
    setTimeout(function() { toast.classList.remove('visible'); }, 4000);
  }

  // ── BAR CHART ANIMATION ──
  var chart = document.querySelector('.adoption-chart');
  if (chart) {
    var barObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        if (e.isIntersecting) {
          var fills = e.target.querySelectorAll('.bar-fill');
          fills.forEach(function(fill, i) {
            setTimeout(function() {
              fill.style.width = fill.getAttribute('data-width') + '%';
            }, i * 200);
          });
          barObserver.unobserve(e.target);
        }
      });
    }, { threshold: 0.3 });
    barObserver.observe(chart);
  }

  // ── PLATFORM DROPDOWN (click/touch/keyboard) ──
  document.querySelectorAll('.nav-dropdown').forEach(function(dd) {
    var trigger = dd.querySelector('.nav-dropdown-trigger');
    if (!trigger) return;
    var setOpen = function(open) {
      dd.classList.toggle('open', open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    trigger.addEventListener('click', function(e) {
      e.preventDefault();
      setOpen(!dd.classList.contains('open'));
    });
    document.addEventListener('click', function(e) {
      if (!dd.contains(e.target)) setOpen(false);
    });
    dd.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.focus();
      }
    });
    // keep aria in sync with hover-open on fine pointers
    if (window.matchMedia('(pointer: fine)').matches) {
      dd.addEventListener('mouseenter', function() { trigger.setAttribute('aria-expanded', 'true'); });
      dd.addEventListener('mouseleave', function() {
        trigger.setAttribute('aria-expanded', dd.classList.contains('open') ? 'true' : 'false');
      });
    }
  });

  // ── HERO PARALLAX + POINTER TILT ──
  var heroAnim = document.querySelector('.hero-anim');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (heroAnim && !reducedMotion.matches) {
    var ticking = false;
    var scrollY = 0;
    var tiltX = 0, tiltY = 0;

    var apply = function() {
      ticking = false;
      if (scrollY < 900) {
        heroAnim.style.setProperty('--hero-shift-y', (scrollY * 0.12).toFixed(1) + 'px');
      }
      heroAnim.style.setProperty('--hero-tilt-x', tiltX.toFixed(2) + 'deg');
      heroAnim.style.setProperty('--hero-tilt-y', tiltY.toFixed(2) + 'deg');
    };
    var request = function() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(apply);
      }
    };

    window.addEventListener('scroll', function() {
      scrollY = window.scrollY;
      request();
    }, { passive: true });

    // pointer tilt: fine pointers only (skip touch), max ±4deg
    if (window.matchMedia('(pointer: fine)').matches) {
      var hero = document.querySelector('.hero');
      if (hero) {
        hero.addEventListener('pointermove', function(e) {
          var r = hero.getBoundingClientRect();
          var nx = (e.clientX - r.left) / r.width - 0.5;
          var ny = (e.clientY - r.top) / r.height - 0.5;
          tiltX = ny * -4;
          tiltY = nx * 4;
          request();
        }, { passive: true });
        hero.addEventListener('pointerleave', function() {
          tiltX = 0;
          tiltY = 0;
          request();
        }, { passive: true });
      }
    }
  }

  // ── SMOOTH SCROLL ──
  document.querySelectorAll('a[href^="#"]').forEach(function(a) {
    a.addEventListener('click', function(e) {
      var target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // ── ZERO SLOP PIPELINE ANIMATION ──
  var pipeline = document.querySelector('.zs-pipeline');
  if (pipeline) {
    var phases = pipeline.querySelectorAll('.zs-phase');
    var arrows = pipeline.querySelectorAll('.zs-arrow');
    var connectors = pipeline.querySelectorAll('.zs-flow-connector');

    var pipelineObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('visible');

        var nodes = el.querySelectorAll('.zs-node');
        nodes.forEach(function(node) {
          var delay = parseInt(node.getAttribute('data-delay') || '0', 10);
          setTimeout(function() { node.classList.add('visible'); }, delay + 200);
        });

        pipelineObserver.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '-30px' });

    phases.forEach(function(p) { pipelineObserver.observe(p); });

    var arrowObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          arrowObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    arrows.forEach(function(a) { arrowObserver.observe(a); });
    connectors.forEach(function(c) { arrowObserver.observe(c); });
  }

})();
