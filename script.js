(function () {
  var html = document.documentElement;
  html.classList.remove('no-js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var motion = hasGsap && !reduceMotion;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // Shared state bridge between scroll choreography & Three.js quantum hero module
  window.__quantumHeroState = {
    scrollExplode: 0,
    manualExplode: 0,
    setManualExplode: null
  };

  /* =========================================================
     Year, Intro Curtain, Theme Toggle & Toast Helper
     ========================================================= */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Fast architectural monogram curtain (~0.75s, instant dismiss for reduced motion)
  var curtain = $('#introCurtain');
  if (curtain) {
    if (reduceMotion) {
      curtain.remove();
    } else {
      setTimeout(function () {
        curtain.classList.add('is-done');
        setTimeout(function () { curtain.remove(); }, 760);
      }, 650);
    }
  }

  // Light Architectural Alabaster <-> Dark Smoked Obsidian Theme Toggle
  var themeToggle = $('#themeToggle');
  var currentTheme = 'light';
  try {
    var savedTheme = localStorage.getItem('pasindu-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') currentTheme = savedTheme;
  } catch (err) { /* ignore storage errors */ }

  function setTheme(theme, persist) {
    currentTheme = theme;
    html.dataset.theme = theme;
    var metaTheme = $('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#11100f' : '#f8f7f4');
    if (themeToggle) {
      var isDark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label', isDark ? 'Switch to Light Alabaster mode' : 'Switch to Smoked Obsidian dark mode');
    }
    if (persist) {
      try { localStorage.setItem('pasindu-theme', theme); } catch (err) { /* ignore */ }
    }
    window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: { theme: theme } }));
  }
  setTheme(currentTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = currentTheme === 'dark' ? 'light' : 'dark';
      setTheme(next, true);
      showToast(next === 'dark' ? 'Smoked Obsidian mode active' : 'Light Alabaster mode active');
    });
  }

  var toastEl = $('#siteToast');
  var toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* =========================================================
     Lenis Smooth Scroll (synced with GSAP ScrollTrigger)
     ========================================================= */
  var lenis = null;
  if (!reduceMotion && typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 1.5
    });
    if (hasGsap) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      })(0);
    }
  }

  // Smooth anchor jumps via Lenis when active
  $$('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var placeholderProject = anchor.getAttribute('data-placeholder-project');
      var placeholderSocial = anchor.getAttribute('data-placeholder-social');
      if (placeholderProject) {
        showToast(placeholderProject + ' case study available on request — scroll down to get in touch.');
      } else if (placeholderSocial) {
        e.preventDefault();
        showToast(placeholderSocial + ' profile link will be added soon.');
        return;
      }
      var targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      var targetEl = targetId === '#top' ? document.body : $(targetId);
      if (targetEl && lenis) {
        e.preventDefault();
        lenis.scrollTo(targetEl, { offset: targetId === '#top' ? 0 : -16 });
      }
    });
  });

  /* =========================================================
     Header: Auto-Hide on Scroll Down + Reveal on Scroll Up
     ========================================================= */
  var header = $('#siteHeader');
  var lastScrollY = window.scrollY;
  function handleHeaderScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    var menuOpen = $('#navLinks').classList.contains('open');
    if (!menuOpen && y > 140 && y > lastScrollY + 4) {
      header.classList.add('is-hidden');
    } else if (y < lastScrollY - 4 || y <= 140) {
      header.classList.remove('is-hidden');
    }
    lastScrollY = y;
  }
  window.addEventListener('scroll', handleHeaderScroll, { passive: true });
  handleHeaderScroll();

  /* =========================================================
     Mobile Navigation Drawer (Rock-Solid Open/Close)
     ========================================================= */
  var menuToggle = $('#menuToggle');
  var navLinks = $('#navLinks');
  function setMenu(open) {
    menuToggle.classList.toggle('open', open);
    navLinks.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) header.classList.remove('is-hidden');
  }
  menuToggle.addEventListener('click', function () {
    setMenu(!navLinks.classList.contains('open'));
  });
  $$('a', navLinks).forEach(function (link) {
    link.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  // Active nav highlighting
  var navAnchors = $$('.nav-links a[href^="#"]:not(.nav-cta)');

  // Friendly check if CV PDF isn't uploaded to assets/ yet (downloads automatically once added!)
  var navCvBtn = $('#navCvBtn');
  if (navCvBtn) {
    navCvBtn.addEventListener('click', function (e) {
      var href = navCvBtn.getAttribute('href') || '';
      if (href.indexOf('assets/') === 0) {
        e.preventDefault();
        fetch(href, { method: 'HEAD' }).then(function (res) {
          if (res.ok) {
            var a = document.createElement('a');
            a.href = href;
            a.download = navCvBtn.getAttribute('download') || 'Pasindu-Piumal-CV.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            showToast('Downloading CV…');
          } else {
            showToast('Place your CV at assets/Pasindu-Piumal-CV.pdf to enable download.');
          }
        }).catch(function () {
          showToast('Place your CV at assets/Pasindu-Piumal-CV.pdf to enable download.');
        });
      }
    });
  }
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navAnchors.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-42% 0px -52% 0px' });
    $$('main section[id], footer[id]').forEach(function (s) { spy.observe(s); });
  }

  /* =========================================================
     Hero: Typed Words & Deconstruct Toggle + Callouts Sync
     ========================================================= */
  var typedEl = $('#typed');
  var words = ['web applications', 'mobile apps', 'scalable APIs', 'SaaS platforms', 'cloud systems'];
  if (typedEl && !reduceMotion) {
    var wIdx = 0, cIdx = words[0].length, deleting = true;
    (function tick() {
      var word = words[wIdx];
      if (deleting) {
        typedEl.textContent = word.slice(0, --cIdx);
        if (cIdx === 0) {
          deleting = false;
          wIdx = (wIdx + 1) % words.length;
          return setTimeout(tick, 300);
        }
        return setTimeout(tick, 38);
      }
      typedEl.textContent = word.slice(0, ++cIdx);
      if (cIdx === word.length) {
        deleting = true;
        return setTimeout(tick, 2200);
      }
      setTimeout(tick, 75 + Math.random() * 50);
    })();
  }

  var explodeToggle = $('#explodeToggle');
  var explodeToggleLabel = $('#explodeToggleLabel');
  var callouts = $$('.callout');
  var progressReadout = $('#heroProgressReadout');

  var heroBackdrop = $('#heroStage');
  function updateCallouts(amount) {
    var pct = Math.round(amount * 100);
    if (progressReadout) {
      progressReadout.textContent = 'LAYER DEPTH ' + (pct < 10 ? '0' : '') + pct + '%';
    }
    if (heroBackdrop) {
      heroBackdrop.classList.toggle('is-deconstructed', amount > 0.22);
    }
    callouts.forEach(function (c, i) {
      var threshold = 0.16 + i * 0.12;
      c.classList.toggle('is-visible', amount >= threshold);
    });
  }
  window.__updateHeroCallouts = updateCallouts;

  if (explodeToggle) {
    explodeToggle.addEventListener('click', function () {
      var isExploded = explodeToggle.getAttribute('aria-pressed') === 'true';
      var next = !isExploded;
      explodeToggle.setAttribute('aria-pressed', String(next));
      explodeToggleLabel.textContent = next ? 'Assemble layers' : 'Deconstruct layers';
      window.__quantumHeroState.manualExplode = next ? 1 : 0;
      var effective = Math.max(window.__quantumHeroState.scrollExplode, window.__quantumHeroState.manualExplode);
      updateCallouts(effective);
    });
  }

  /* =========================================================
     Marquee Seamless Duplication
     ========================================================= */
  $$('.marquee-track').forEach(function (track) {
    track.insertAdjacentHTML('beforeend', track.innerHTML);
  });

  /* =========================================================
     Project Visuals: Live Server Telemetry Logs & Cart Badge
     ========================================================= */
  var termBody = $('#termBody');
  var logs = [
    ['GET', '/api/v1/bookings', 200, '12ms'],
    ['POST', '/api/v1/bookings', 201, '34ms'],
    ['GET', '/api/v1/users/me', 200, '8ms'],
    ['PUT', '/api/v1/bookings/42', 200, '19ms'],
    ['POST', '/api/v1/auth/token', 200, '26ms'],
    ['GET', '/api/v1/slots?day=now', 200, '11ms'],
    ['DELETE', '/api/v1/cache/stale', 204, '7ms'],
    ['POST', '/jobs/reminders/push', 202, '6ms']
  ];
  var logIdx = 0;
  function appendLog() {
    if (!termBody) return;
    var l = logs[logIdx++ % logs.length];
    var row = document.createElement('div');
    row.className = 'log-row';
    row.innerHTML =
      '<span class="log-m m-' + l[0] + '">' + l[0] + '</span>' +
      '<span class="log-p">' + esc(l[1]) + '</span>' +
      '<span class="log-st">' + l[2] + '</span>' +
      '<span class="log-ms">' + l[3] + '</span>';
    termBody.appendChild(row);
    while (termBody.children.length > 7) termBody.removeChild(termBody.firstChild);
  }
  if (termBody) {
    for (var i = 0; i < 6; i++) appendLog();
    if (!reduceMotion) {
      var termVisible = false;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          termVisible = entries[0].isIntersecting;
        }, { threshold: 0.1 }).observe(termBody);
      } else {
        termVisible = true;
      }
      setInterval(function () { if (termVisible) appendLog(); }, 1100);
    }
  }

  var cartCount = $('#cartCount');
  var storeToast = $('.store-toast');
  if (cartCount && storeToast && !reduceMotion) {
    storeToast.addEventListener('animationiteration', function () {
      var n = parseInt(cartCount.textContent, 10) + 1;
      cartCount.textContent = n > 9 ? 1 : n;
    });
  }

  /* =========================================================
     Process Hairline Accordion
     ========================================================= */
  var accItems = $$('.acc-item');
  accItems.forEach(function (item) {
    var btn = $('.acc-trigger', item);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isOpen = item.classList.contains('is-open');
      accItems.forEach(function (other) {
        other.classList.remove('is-open');
        var ob = $('.acc-trigger', other);
        if (ob) ob.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* =========================================================
     Full-Window In-Site Case-Study Modal (with Visual Gallery & Prev/Next)
     TODO: Replace sample case study details, images & links with your real projects.
     To show real screenshots, add image URLs to the `images` array on any project.
     ========================================================= */
  var CASE_ORDER = ['project-1', 'project-2', 'project-3', 'project-4'];
  var CASE_STUDIES = {
    'project-1': {
      num: '01',
      cat: 'SaaS Platform',
      title: 'Project One',
      visualSel: '.v-dash',
      summary: 'A multi-tenant subscription analytics platform engineered for real-time revenue telemetry, role-based access control, and automated Stripe billing.',
      specs: [
        { label: 'Role', value: 'Full-Stack Engineer' },
        { label: 'Scope', value: 'Web App · API · Billing' },
        { label: 'Database', value: 'PostgreSQL' },
        { label: 'Status', value: 'Production Ready' }
      ],
      // Optional: set heroImg / secondaryImgs to real screenshot paths (e.g. 'assets/p1-main.webp')
      heroImg: '',
      heroCaption: 'Interactive Revenue & Cohort Telemetry View',
      sideCards: [
        {
          code: 'FIG 02',
          caption: 'Billing & Role Permissions Matrix',
          title: 'Multi-Tenant Access',
          items: [
            { tag: 'AUTH', label: 'JWT + Refresh' },
            { tag: 'RBAC', label: 'Admin / Member' },
            { tag: 'STRIPE', label: 'Webhook Sync' }
          ]
        },
        {
          code: 'FIG 03',
          caption: 'Query Performance Pipeline',
          title: 'Indexed Analytics',
          items: [
            { tag: 'VIEWS', label: 'Materialized SQL' },
            { tag: 'CACHE', label: 'Sub-120ms Read' },
            { tag: 'EXPORT', label: 'Instant CSV' }
          ]
        }
      ],
      flow: [
        { name: 'React + TS', sub: 'Dashboard UI' },
        { name: 'Node.js API', sub: 'REST + Auth' },
        { name: 'Stripe Hooks', sub: 'Billing Sync' },
        { name: 'PostgreSQL', sub: 'Indexed Views' }
      ],
      metrics: [
        { value: '< 120ms', label: 'Median API latency' },
        { value: '99.98%', label: 'Production uptime' },
        { value: 'Full-Stack', label: 'Architecture scope' }
      ],
      problem: 'Growing SaaS teams needed one clean interface to inspect subscription cohorts, manage user seats, and catch failed renewals without stitching together three separate spreadsheets.',
      arch: 'Built a React + TypeScript frontend backed by a modular Node.js REST service and PostgreSQL with indexed materialized views for instant chart aggregation, plus Stripe webhook idempotency.',
      highlights: [
        'Role-based workspace permissions & secure JWT session refresh flow',
        'Idempotent Stripe webhook pipeline handling upgrades, prorations & dunning',
        'Responsive dashboard charts and exportable CSV financial reports'
      ],
      tags: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Stripe'],
      repo: 'https://github.com/whoispasindu'
    },
    'project-2': {
      num: '02',
      cat: 'Mobile App',
      title: 'Project Two',
      visualSel: '.v-mobile',
      summary: 'Cross-platform iOS and Android logistics app with live courier GPS streaming, route ETAs, and instant push status updates.',
      specs: [
        { label: 'Role', value: 'Mobile & Backend Dev' },
        { label: 'Platforms', value: 'iOS & Android' },
        { label: 'Realtime', value: 'WebSockets + FCM' },
        { label: 'Status', value: 'Cross-Platform' }
      ],
      heroImg: '',
      heroCaption: 'Live Delivery Tracking & Courier Telemetry',
      sideCards: [
        {
          code: 'FIG 02',
          caption: 'Geolocation & Route Interpolation',
          title: 'Smooth Map Sync',
          items: [
            { tag: 'GPS', label: 'Adaptive Poll' },
            { tag: 'MAPS', label: 'Polyline ETA' },
            { tag: 'BATTERY', label: 'Low-Drain BG' }
          ]
        },
        {
          code: 'FIG 03',
          caption: 'Offline Queue & Push Delivery',
          title: 'Resilient State',
          items: [
            { tag: 'FCM', label: 'Instant Push' },
            { tag: 'CACHE', label: 'Offline Sync' },
            { tag: 'PROOF', label: 'Photo Confirm' }
          ]
        }
      ],
      flow: [
        { name: 'React Native', sub: 'iOS + Android' },
        { name: 'Maps API', sub: 'Live Polylines' },
        { name: 'WebSocket', sub: 'GPS Stream' },
        { name: 'Firebase', sub: 'Auth + Push' }
      ],
      metrics: [
        { value: 'iOS & Android', label: 'Single codebase' },
        { value: 'Real-Time', label: 'WebSocket GPS sync' },
        { value: 'Offline-First', label: 'Local state cache' }
      ],
      problem: 'Customers had zero visibility between order confirmation and doorstep arrival, driving repetitive support messages during peak delivery windows.',
      arch: 'Engineered in React Native with Firebase Cloud Messaging for reliable background push notifications, Maps API polyline interpolation, and lightweight WebSocket telemetry.',
      highlights: [
        'Battery-conscious background location publishing with smooth map marker interpolation',
        'Automated status milestones pushing live notifications to customer devices',
        'Resilient offline queue that syncs proof-of-delivery events once back online'
      ],
      tags: ['React Native', 'Firebase', 'Maps API', 'WebSockets'],
      repo: 'https://github.com/whoispasindu'
    },
    'project-3': {
      num: '03',
      cat: 'E-commerce',
      title: 'Project Three',
      visualSel: '.v-shop',
      summary: 'A fast, conversion-focused online storefront featuring instant faceted search, persistent carts, secure payments, and a custom inventory admin panel.',
      specs: [
        { label: 'Role', value: 'Full-Stack Developer' },
        { label: 'Framework', value: 'Next.js App Router' },
        { label: 'Data Layer', value: 'MongoDB' },
        { label: 'Performance', value: '98 Lighthouse' }
      ],
      heroImg: '',
      heroCaption: 'Responsive Storefront & Instant Cart Experience',
      sideCards: [
        {
          code: 'FIG 02',
          caption: 'Faceted Catalog Search Pipeline',
          title: 'Sub-Second Discovery',
          items: [
            { tag: 'ISR', label: 'Edge Cached' },
            { tag: 'SEARCH', label: 'Instant Filter' },
            { tag: 'VARIANTS', label: 'Live Stock' }
          ]
        },
        {
          code: 'FIG 03',
          caption: 'Operations & Fulfillment Console',
          title: 'Inventory Admin',
          items: [
            { tag: 'ORDERS', label: 'Status Track' },
            { tag: 'PROMOS', label: 'Coupon Rules' },
            { tag: 'EMAILS', label: 'Auto Receipts' }
          ]
        }
      ],
      flow: [
        { name: 'Next.js SSR', sub: 'Storefront' },
        { name: 'MongoDB', sub: 'Product Catalog' },
        { name: 'Checkout API', sub: 'Multi-Currency' },
        { name: 'Admin Portal', sub: 'Fulfillment' }
      ],
      metrics: [
        { value: '98 / 100', label: 'Lighthouse performance' },
        { value: 'SSR + ISR', label: 'SEO product pages' },
        { value: 'Admin + Store', label: 'Unified platform' }
      ],
      problem: 'Off-the-shelf store templates felt sluggish on mobile networks and made custom inventory workflows and bundle pricing painful to manage.',
      arch: 'Implemented with Next.js App Router for static/incremental product rendering, MongoDB aggregation pipelines for instant filtering, and a clean protected admin portal.',
      highlights: [
        'Sub-second product search, variant switching, and persistent cart sync across devices',
        'Secure multi-currency payment checkout with automated order confirmation emails',
        'Dedicated inventory, discount code, and fulfillment management dashboard'
      ],
      tags: ['Next.js', 'MongoDB', 'Payments', 'Tailwind CSS'],
      repo: 'https://github.com/whoispasindu'
    },
    'project-4': {
      num: '04',
      cat: 'Backend & API',
      title: 'Project Four',
      visualSel: '.v-api',
      summary: 'A high-throughput scheduling and booking backend powering web and mobile clients with atomic slot locking, Redis job queues, and email reminders.',
      specs: [
        { label: 'Role', value: 'Backend Architect' },
        { label: 'Runtime', value: 'Node.js + Docker' },
        { label: 'Infra', value: 'AWS + Redis' },
        { label: 'Reliability', value: 'Atomic Locks' }
      ],
      heroImg: '',
      heroCaption: 'Production Request Telemetry & Queue Throughput',
      sideCards: [
        {
          code: 'FIG 02',
          caption: 'Concurrency & Slot Reservation Guard',
          title: 'Zero Double-Bookings',
          items: [
            { tag: 'LOCK', label: 'Atomic Tx' },
            { tag: 'RATE', label: 'API Limits' },
            { tag: 'AUTH', label: 'Scoped JWT' }
          ]
        },
        {
          code: 'FIG 03',
          caption: 'Background Job & CI/CD Pipeline',
          title: 'Async Workers',
          items: [
            { tag: 'REDIS', label: 'BullMQ Jobs' },
            { tag: 'DOCKER', label: 'Zero-Downtime' },
            { tag: 'LOGS', label: 'JSON Metrics' }
          ]
        }
      ],
      flow: [
        { name: 'Clients', sub: 'Web + Mobile' },
        { name: 'Node.js API', sub: 'Atomic Locks' },
        { name: 'Redis Queue', sub: 'Async Workers' },
        { name: 'AWS ECS', sub: 'Docker CI/CD' }
      ],
      metrics: [
        { value: 'Zero', label: 'Double-booking races' },
        { value: 'Dockerized', label: 'CI/CD on AWS' },
        { value: 'Redis Queues', label: 'Async notifications' }
      ],
      problem: 'Concurrent booking requests during busy hours caused race conditions, double-booked slots, and synchronous email calls that slowed down checkout responses.',
      arch: 'Architected a containerized Node.js API on AWS with transactional slot locks, Redis-backed BullMQ reminder workers, structured request telemetry, and automated GitHub Actions deploys.',
      highlights: [
        'Transactional concurrency guards preventing double bookings under load',
        'Asynchronous Redis worker queues for scheduled reminders and webhook retries',
        'Automated Docker builds, health checks, and structured JSON logging'
      ],
      tags: ['Node.js', 'Docker', 'AWS', 'Redis', 'CI/CD'],
      repo: 'https://github.com/whoispasindu'
    }
  };

  var caseModal = $('#caseModal');
  var caseScroll = $('#caseScroll');
  var caseBackBtn = $('#caseBackBtn');
  var caseCloseBtn = $('#caseCloseBtn');
  var casePrevBtn = $('#casePrevBtn');
  var caseNextBtn = $('#caseNextBtn');
  var caseNextBigBtn = $('#caseNextBigBtn');
  var caseContactBtn = $('#caseContactBtn');
  var activeCaseId = null;

  function renderCaseModal(id) {
    var cs = CASE_STUDIES[id];
    if (!cs || !caseModal) return;
    activeCaseId = id;
    var idx = CASE_ORDER.indexOf(id);
    var nextId = CASE_ORDER[(idx + 1) % CASE_ORDER.length];
    var nextCs = CASE_STUDIES[nextId];

    $('#caseNum').textContent = cs.num + ' / 0' + CASE_ORDER.length;
    $('#caseCat').textContent = cs.cat;
    $('#caseKicker').textContent = cs.num + ' / ' + cs.cat;
    $('#caseTitle').textContent = cs.title;
    $('#caseSummary').textContent = cs.summary;
    $('#caseProblem').textContent = cs.problem;
    $('#caseArch').textContent = cs.arch;
    $('#caseRepoBtn').href = cs.repo;
    $('#caseNextTitle').textContent = nextCs.title + ' →';

    $('#caseSpecs').innerHTML = cs.specs.map(function (sp) {
      return '<div class="case-spec"><span>' + esc(sp.label) + '</span><strong>' + esc(sp.value) + '</strong></div>';
    }).join('');

    $('#caseMetrics').innerHTML = cs.metrics.map(function (m) {
      return '<div class="dm-card"><strong>' + esc(m.value) + '</strong><span>' + esc(m.label) + '</span></div>';
    }).join('');

    $('#caseFlow').innerHTML = cs.flow.map(function (f, i) {
      var arrow = i < cs.flow.length - 1 ? '<span class="flow-arrow" aria-hidden="true">→</span>' : '';
      return '<div class="flow-node"><span>' + esc(f.name) + '</span><small>' + esc(f.sub) + '</small></div>' + arrow;
    }).join('');

    $('#caseHighlights').innerHTML = cs.highlights.map(function (h) {
      return '<li>' + esc(h) + '</li>';
    }).join('');

    $('#caseTags').innerHTML = cs.tags.map(function (t) {
      return '<li>' + esc(t) + '</li>';
    }).join('');

    // Build visual showcase gallery: primary image (or cloned live UI mockup) + 2 structured visual frames
    var gallery = $('#caseGallery');
    var primaryStageHtml = '';
    if (cs.heroImg) {
      primaryStageHtml = '<img src="' + esc(cs.heroImg) + '" alt="' + esc(cs.title) + ' preview">';
    } else {
      var srcVisual = $(cs.visualSel);
      primaryStageHtml = srcVisual ? srcVisual.innerHTML.replace(/id="[^"]*"/g, '') : '';
    }

    var sideHtml = cs.sideCards.map(function (sc) {
      var blocks = sc.items.map(function (it) {
        return '<div class="cw-block"><em>' + esc(it.tag) + '</em><strong>' + esc(it.label) + '</strong></div>';
      }).join('');
      return (
        '<figure class="case-shot">' +
          '<div class="case-shot-stage">' +
            '<div class="case-wireframe">' +
              '<div class="cw-bar"><strong>' + esc(sc.title) + '</strong><span>' + esc(sc.code) + '</span></div>' +
              '<div class="cw-blocks">' + blocks + '</div>' +
            '</div>' +
          '</div>' +
          '<figcaption class="case-shot-cap"><b>' + esc(sc.code) + '</b><span>' + esc(sc.caption) + '</span></figcaption>' +
        '</figure>'
      );
    }).join('');

    gallery.innerHTML =
      '<figure class="case-shot">' +
        '<div class="case-shot-stage">' + primaryStageHtml + '</div>' +
        '<figcaption class="case-shot-cap"><b>FIG 01</b><span>' + esc(cs.heroCaption) + '</span></figcaption>' +
      '</figure>' +
      '<div class="case-gallery-side">' + sideHtml + '</div>';

    if (caseScroll) caseScroll.scrollTop = 0;
  }

  function openCaseModal(id) {
    renderCaseModal(id);
    if (!caseModal) return;
    caseModal.classList.add('is-open');
    caseModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  }

  function closeCaseModal() {
    if (!caseModal || !caseModal.classList.contains('is-open')) return;
    caseModal.classList.remove('is-open');
    caseModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
  }

  function stepCaseModal(dir) {
    if (!activeCaseId) return;
    var idx = CASE_ORDER.indexOf(activeCaseId);
    var targetIdx = (idx + dir + CASE_ORDER.length) % CASE_ORDER.length;
    renderCaseModal(CASE_ORDER[targetIdx]);
  }

  $$('[data-case]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      openCaseModal(trigger.getAttribute('data-case'));
    });
  });
  if (caseBackBtn) caseBackBtn.addEventListener('click', closeCaseModal);
  if (caseCloseBtn) caseCloseBtn.addEventListener('click', closeCaseModal);
  if (casePrevBtn) casePrevBtn.addEventListener('click', function () { stepCaseModal(-1); });
  if (caseNextBtn) caseNextBtn.addEventListener('click', function () { stepCaseModal(1); });
  if (caseNextBigBtn) caseNextBigBtn.addEventListener('click', function () { stepCaseModal(1); });
  if (caseContactBtn) caseContactBtn.addEventListener('click', closeCaseModal);
  document.addEventListener('keydown', function (e) {
    if (!caseModal || !caseModal.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeCaseModal();
    else if (e.key === 'ArrowRight') stepCaseModal(1);
    else if (e.key === 'ArrowLeft') stepCaseModal(-1);
  });

  /* =========================================================
     Interactive Competition Certificate & Credential Viewer
     TODO: Add your real certificate images (e.g. certImg: 'assets/cert-1.webp')
     and verification links (verifyUrl: 'https://...') below.
     ========================================================= */
  var AWARD_ORDER = ['award-1', 'award-2', 'award-3'];
  var AWARDS_DATA = {
    'award-1': {
      rank: '1st Place',
      category: 'Competition Achievement',
      title: 'Competition Name',
      org: 'Organizer',
      year: '20XX',
      role: 'Lead Full-Stack Developer',
      credentialId: 'CERT-20XX-001',
      desc: 'Awarded 1st place for designing and building a complete working product under competition constraints—standing out to the judges for technical execution, clean UX, and live reliability.',
      certImg: '',     // e.g. 'assets/cert-competition-1.webp'
      verifyUrl: ''    // e.g. 'https://drive.google.com/...' or Credly / LinkedIn credential URL
    },
    'award-2': {
      rank: '2nd Place',
      category: 'Hackathon Finalist',
      title: 'Hackathon Name',
      org: 'Organizer',
      year: '20XX',
      role: 'Full-Stack & Architecture',
      credentialId: 'HACK-20XX-002',
      desc: 'Secured 2nd place after shipping an end-to-end prototype—frontend, real-time API, and cloud deployment—within the hackathon sprint.',
      certImg: '',
      verifyUrl: ''
    },
    'award-3': {
      rank: 'Top 10 Finalist',
      category: 'National Competition',
      title: 'Competition Name',
      org: 'Organizer',
      year: '20XX',
      role: 'Software Engineer',
      credentialId: 'FINAL-20XX-003',
      desc: 'Ranked among the Top 10 national finalists for engineering a scalable technical solution evaluated on architecture, performance, and real-world impact.',
      certImg: '',
      verifyUrl: ''
    }
  };

  var certModal = $('#certModal');
  var certBackdrop = $('#certBackdrop');
  var certCloseBtn = $('#certCloseBtn');
  var certDoneBtn = $('#certDoneBtn');
  var certPrevBtn = $('#certPrevBtn');
  var certNextBtn = $('#certNextBtn');
  var certVerifyBtn = $('#certVerifyBtn');
  var activeAwardId = null;

  function renderCertModal(id) {
    var aw = AWARDS_DATA[id];
    if (!aw || !certModal) return;
    activeAwardId = id;

    $('#certRankPill').textContent = aw.rank;
    $('#certOrgMeta').textContent = aw.org + ' · ' + aw.year;
    $('#certCategory').textContent = aw.category;
    $('#certTitle').textContent = aw.title;
    $('#certDesc').textContent = aw.desc;

    $('#certInfoGrid').innerHTML =
      '<div class="ci-item"><span>Organizer</span><strong>' + esc(aw.org) + '</strong></div>' +
      '<div class="ci-item"><span>Year</span><strong>' + esc(aw.year) + '</strong></div>' +
      '<div class="ci-item"><span>Role</span><strong>' + esc(aw.role) + '</strong></div>' +
      '<div class="ci-item"><span>Credential ID</span><strong>' + esc(aw.credentialId) + '</strong></div>';

    var stage = $('#certVisualStage');
    if (aw.certImg) {
      stage.innerHTML = '<img src="' + esc(aw.certImg) + '" alt="' + esc(aw.title) + ' certificate">';
    } else {
      stage.innerHTML =
        '<div class="cert-plaque">' +
          '<div class="cp-head"><span>' + esc(aw.org) + '</span><b>' + esc(aw.rank) + '</b></div>' +
          '<div class="cp-center">' +
            '<span class="cp-eyebrow">Certificate of Achievement</span>' +
            '<strong class="cp-recipient">Pasindu Piumal</strong>' +
            '<span class="cp-award-title">' + esc(aw.title) + '</span>' +
          '</div>' +
          '<div class="cp-foot">' +
            '<span>ID: ' + esc(aw.credentialId) + '</span>' +
            '<span class="cp-verified"><span class="status-dot"></span>Verified · ' + esc(aw.year) + '</span>' +
          '</div>' +
        '</div>';
    }

    if (certVerifyBtn) {
      if (aw.verifyUrl) {
        certVerifyBtn.href = aw.verifyUrl;
        certVerifyBtn.removeAttribute('data-no-url');
        certVerifyBtn.textContent = 'Verify / Open Certificate ↗';
      } else {
        certVerifyBtn.href = '#journey';
        certVerifyBtn.setAttribute('data-no-url', 'true');
        certVerifyBtn.textContent = 'Add Certificate Link / Image';
      }
    }
  }

  function openCertModal(id) {
    renderCertModal(id);
    if (!certModal) return;
    certModal.classList.add('is-open');
    certModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  }

  function closeCertModal() {
    if (!certModal || !certModal.classList.contains('is-open')) return;
    certModal.classList.remove('is-open');
    certModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
  }

  function stepCertModal(dir) {
    if (!activeAwardId) return;
    var idx = AWARD_ORDER.indexOf(activeAwardId);
    renderCertModal(AWARD_ORDER[(idx + dir + AWARD_ORDER.length) % AWARD_ORDER.length]);
  }

  $$('[data-award]').forEach(function (row) {
    row.addEventListener('click', function () {
      openCertModal(row.getAttribute('data-award'));
    });
    row.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCertModal(row.getAttribute('data-award'));
      }
    });
  });
  if (certCloseBtn) certCloseBtn.addEventListener('click', closeCertModal);
  if (certDoneBtn) certDoneBtn.addEventListener('click', closeCertModal);
  if (certBackdrop) certBackdrop.addEventListener('click', closeCertModal);
  if (certPrevBtn) certPrevBtn.addEventListener('click', function () { stepCertModal(-1); });
  if (certNextBtn) certNextBtn.addEventListener('click', function () { stepCertModal(1); });
  if (certVerifyBtn) {
    certVerifyBtn.addEventListener('click', function (e) {
      if (certVerifyBtn.getAttribute('data-no-url') === 'true') {
        e.preventDefault();
        showToast('Add your certificate URL or image in AWARDS_DATA inside script.js');
      }
    });
  }
  document.addEventListener('keydown', function (e) {
    if (!certModal || !certModal.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeCertModal();
    else if (e.key === 'ArrowRight') stepCertModal(1);
    else if (e.key === 'ArrowLeft') stepCertModal(-1);
  });

  /* =========================================================
     Inline Client Contact Form (Web3Forms / Formspree or mailto fallback)
     ========================================================= */
  var contactForm = $('#contactForm');
  var contactStatus = $('#contactFormStatus');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (contactForm.elements.name.value || '').trim();
      var email = (contactForm.elements.email.value || '').trim();
      var type = (contactForm.elements.type.value || 'Project Inquiry').trim();
      var message = (contactForm.elements.message.value || '').trim();

      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
        if (contactStatus) {
          contactStatus.textContent = 'Please fill in your name, a valid email, and a brief message.';
          contactStatus.className = 'form-note is-error';
        }
        return;
      }

      var endpoint = (contactForm.getAttribute('data-endpoint') || '').trim();
      if (endpoint) {
        if (contactStatus) {
          contactStatus.textContent = 'Sending message…';
          contactStatus.className = 'form-note';
        }
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ name: name, email: email, type: type, message: message })
        }).then(function (res) {
          if (!res.ok) throw new Error('Request failed');
          contactForm.reset();
          if (contactStatus) {
            contactStatus.textContent = '✓ Message sent! I will reply within a day.';
            contactStatus.className = 'form-note is-success';
          }
          showToast('Message sent — thank you!');
        }).catch(function () {
          if (contactStatus) {
            contactStatus.textContent = 'Could not send directly — please email hello@example.com.';
            contactStatus.className = 'form-note is-error';
          }
        });
      } else {
        // Zero-backend GitHub Pages default: clean confirmation + ready mailto draft
        var subject = encodeURIComponent('[' + type + '] Inquiry from ' + name);
        var body = encodeURIComponent('Hi Pasindu,\n\n' + message + '\n\nBest,\n' + name + ' (' + email + ')');
        if (contactStatus) {
          contactStatus.textContent = '✓ Ready to send! Draft prepared for hello@example.com.';
          contactStatus.className = 'form-note is-success';
        }
        showToast('Draft prepared for ' + name + ' — thank you!');
        contactForm.reset();
        // Open mail client gently without disrupting page scroll
        var mailLink = document.createElement('a');
        mailLink.href = 'mailto:hello@example.com?subject=' + subject + '&body=' + body;
        mailLink.style.display = 'none';
        document.body.appendChild(mailLink);
        mailLink.click();
        mailLink.remove();
      }
    });
  }

  /* =========================================================
     One-Click Copy Email (+ Keyboard Shortcut 'C')
     ========================================================= */
  var copyBtn = $('#copyEmailBtn');
  var copyText = $('#copyEmailText');
  function copyEmail() {
    if (!copyBtn) return;
    var email = copyBtn.getAttribute('data-email') || 'hello@example.com';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(onCopied, fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = email;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) { /* ignore */ }
      document.body.removeChild(ta);
      onCopied();
    }
    function onCopied() {
      copyBtn.classList.add('is-copied');
      if (copyText) copyText.textContent = '✓ Copied';
      showToast('Copied ' + email + ' to clipboard');
      setTimeout(function () {
        copyBtn.classList.remove('is-copied');
        if (copyText) copyText.textContent = 'Copy';
      }, 2200);
    }
  }
  if (copyBtn) copyBtn.addEventListener('click', copyEmail);

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'c' || e.key === 'C') copyEmail();
  });

  /* =========================================================
     GSAP ScrollTrigger Choreography
     ========================================================= */
  if (!motion) return;

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out' });

  // Scroll progress rail
  gsap.to('#progressBar', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.25 }
  });

  // Hero entrance (never touch mobile nav-links opacity!)
  gsap.from('.hero-reveal', {
    y: 26,
    opacity: 0,
    duration: 0.9,
    stagger: 0.08,
    clearProps: 'opacity,transform'
  });

  // Pinned Hero: Scroll-to-Deconstruct the 3D Quantum Chandelier on desktop
  var mm = gsap.matchMedia();
  mm.add('(min-width: 921px)', function () {
    ScrollTrigger.create({
      trigger: '#home',
      start: 'top top',
      end: '+=115%',
      pin: '#heroPin',
      scrub: 0.6,
      anticipatePin: 1,
      onUpdate: function (self) {
        var p = Math.min(1, Math.max(0, self.progress * 1.15));
        window.__quantumHeroState.scrollExplode = p;
        var effective = Math.max(p, window.__quantumHeroState.manualExplode);
        updateCallouts(effective);
      }
    });
  });

  // On tablet/mobile, gently separate layers as hero scrolls past without locking scroll
  mm.add('(max-width: 920px)', function () {
    ScrollTrigger.create({
      trigger: '#home',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: function (self) {
        window.__quantumHeroState.scrollExplode = Math.min(1, self.progress * 1.3);
      }
    });
  });

  // Self-drawing architectural hairline dividers
  $$('.section-rule .rule-line').forEach(function (line) {
    gsap.from(line, {
      scaleX: 0,
      duration: 0.95,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: line, start: 'top 90%', once: true }
    });
  });

  // Optical focus-in reveals on major section headings
  $$('.section-title, .footer-title').forEach(function (heading) {
    gsap.from(heading, {
      y: 24,
      opacity: 0,
      filter: 'blur(6px)',
      duration: 0.9,
      ease: 'power3.out',
      clearProps: 'opacity,transform,filter',
      scrollTrigger: { trigger: heading, start: 'top 88%', once: true }
    });
  });

  // Generic section reveals (skip headings already animated above)
  $$('.reveal-up:not(.section-title):not(.footer-title)').forEach(function (el) {
    gsap.from(el, {
      y: 34,
      opacity: 0,
      duration: 0.85,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // Capability pillars: staggered entrance + brief frosted-grid unveil
  var pillarCards = $$('.reveal-card');
  if (pillarCards.length) {
    gsap.from(pillarCards, {
      y: 44,
      opacity: 0,
      duration: 0.9,
      stagger: 0.1,
      clearProps: 'opacity,transform',
      scrollTrigger: {
        trigger: '.pillars-grid',
        start: 'top 84%',
        once: true,
        onEnter: function () {
          pillarCards.forEach(function (card, idx) {
            card.classList.add('is-unveiling');
            setTimeout(function () { card.classList.remove('is-unveiling'); }, 360 + idx * 110);
          });
        }
      }
    });
  }

  // About statement word-by-word illumination
  var statement = $('#statement');
  if (statement) {
    var sWords = statement.textContent.trim().split(/\s+/);
    statement.innerHTML = sWords.map(function (w) { return '<span class="sw">' + esc(w) + '</span>'; }).join(' ');
    var sw = $$('.sw', statement);
    gsap.set(sw, { opacity: 0.22 });
    gsap.to(sw, {
      opacity: 1,
      ease: 'none',
      stagger: 0.08,
      scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 52%', scrub: true }
    });
  }

  // Footer globe monument subtle rise on scroll
  var footerMonumentEl = $('#footerMonument');
  if (footerMonumentEl) {
    gsap.fromTo('#footerGlobeCanvas', { y: 40, opacity: 0.6 }, {
      y: 0,
      opacity: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '.footer-monument',
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.7
      }
    });
  }

  /* =========================================================
     Kinetic Precision Cursor + Magnetic Buttons + Click Ripples
     ========================================================= */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Tactile click/tap ripple works on both desktop and touch devices
  document.addEventListener('pointerdown', function (e) {
    if (reduceMotion) return;
    var ripple = document.createElement('span');
    ripple.className = 'cursor-ripple';
    ripple.style.left = e.clientX + 'px';
    ripple.style.top = e.clientY + 'px';
    document.body.appendChild(ripple);
    setTimeout(function () { ripple.remove(); }, 680);
  }, { passive: true });

  if (finePointer) {
    var dot = $('#cursorDot');
    var ring = $('#cursorRing');
    var label = $('#cursorLabel');

    if (dot && ring) {
      html.classList.add('has-cursor', 'cursor-hidden');

      var mx = -100, my = -100;
      var rx = -100, ry = -100;
      var hasMoved = false;

      window.addEventListener('mousemove', function (e) {
        mx = e.clientX;
        my = e.clientY;
        if (!hasMoved) {
          rx = mx;
          ry = my;
          hasMoved = true;
          html.classList.remove('cursor-hidden');
        }
      }, { passive: true });

      document.addEventListener('mouseleave', function () {
        html.classList.add('cursor-hidden');
        hasMoved = false;
      });

      window.addEventListener('mousedown', function () {
        ring.classList.add('is-down');
        dot.classList.add('is-down');
      });
      window.addEventListener('mouseup', function () {
        ring.classList.remove('is-down');
        dot.classList.remove('is-down');
      });

      document.addEventListener('mouseover', function (e) {
        var interactive = e.target.closest('a, button, .marquee-track span');
        var projectVisual = e.target.closest('.project-visual');
        var pillarCard = e.target.closest('.pillar-card');
        var heroPin = e.target.closest('.hero-pin');
        var globeArea = e.target.closest('.footer-monument');

        var badgeText = '';
        if (!interactive) {
          if (projectVisual) badgeText = 'Inspect';
          else if (pillarCard) badgeText = 'Explore';
          else if (globeArea) badgeText = 'Spin';
          else if (heroPin) badgeText = 'Orbit';
        }

        if (badgeText) {
          label.textContent = badgeText;
          ring.classList.add('is-badge');
          dot.classList.add('is-badge');
          ring.classList.remove('is-hover');
          dot.classList.remove('is-hover');
        } else if (interactive) {
          ring.classList.add('is-hover');
          dot.classList.add('is-hover');
          ring.classList.remove('is-badge');
          dot.classList.remove('is-badge');
        } else {
          ring.classList.remove('is-hover', 'is-badge');
          dot.classList.remove('is-hover', 'is-badge');
        }
      });

      // Smooth RAF loop with subtle velocity stretch on fast mouse movement
      (function animateCursor() {
        requestAnimationFrame(animateCursor);
        if (!hasMoved) return;
        var dx = mx - rx;
        var dy = my - ry;
        rx += dx * 0.18;
        ry += dy * 0.18;

        dot.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0)';

        var speed = Math.min(28, Math.hypot(dx, dy));
        var isBadge = ring.classList.contains('is-badge');
        if (speed > 1.5 && !isBadge) {
          var angle = Math.atan2(dy, dx) * (180 / Math.PI);
          var stretch = 1 + speed * 0.012;
          var squash = 1 - speed * 0.006;
          ring.style.transform =
            'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0) rotate(' +
            angle.toFixed(1) + 'deg) scale(' + stretch.toFixed(3) + ',' + squash.toFixed(3) + ')';
        } else {
          ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
        }
      })();
    }

    // Subtle magnetic pull on primary CTA buttons
    $$('.btn, .nav-cta, .stage-btn').forEach(function (btn) {
      var xTo = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' });
      var yTo = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' });
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.22);
        yTo((e.clientY - r.top - r.height / 2) * 0.28);
      });
      btn.addEventListener('mouseleave', function () {
        xTo(0);
        yTo(0);
      });
    });

    // Cursor-reactive warm specular spotlights on architectural surfaces
    $$('.spotlight-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });

    // Damped 3D perspective tilt on capability cards, project mockups & portrait frame
    $$('[data-tilt-3d]').forEach(function (el) {
      var maxDeg = parseFloat(el.getAttribute('data-tilt-3d')) || 5;
      var rxTo = gsap.quickTo(el, 'rotationX', { duration: 0.55, ease: 'power3.out' });
      var ryTo = gsap.quickTo(el, 'rotationY', { duration: 0.55, ease: 'power3.out' });
      el.addEventListener('mouseenter', function () {
        gsap.set(el, { transformPerspective: 1000 });
      });
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        ryTo(nx * maxDeg * 2);
        rxTo(-ny * maxDeg * 2);
      }, { passive: true });
      el.addEventListener('mouseleave', function () {
        rxTo(0);
        ryTo(0);
      });
    });
  }

  /* =========================================================
     Continuous 60fps 3D-Projected Ambient Architectural Field
     Renders subtle rotating 3D tilted quantum wafer rings &
     constellation filaments behind every scrolled section below the hero,
     synced with Light Alabaster & Dark Smoked Obsidian mode.
     ========================================================= */
  var ambCanvas = $('#ambientCanvas');
  if (ambCanvas && !reduceMotion) {
    var ctx = ambCanvas.getContext('2d');
    var aw = 0, ah = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var mouseX = -999, mouseY = -999;
    var scrollY = window.scrollY;
    var smoothScroll = scrollY;

    function resizeAmb() {
      aw = window.innerWidth;
      ah = window.innerHeight;
      ambCanvas.width = Math.floor(aw * dpr);
      ambCanvas.height = Math.floor(ah * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeAmb();
    window.addEventListener('resize', resizeAmb);
    window.addEventListener('scroll', function () { scrollY = window.scrollY; }, { passive: true });
    window.addEventListener('mousemove', function (e) { mouseX = e.clientX; mouseY = e.clientY; }, { passive: true });
    document.addEventListener('mouseleave', function () { mouseX = -999; mouseY = -999; });

    var nodes = [];
    for (var n = 0; n < 24; n++) {
      nodes.push({
        x: Math.random() * 1.1 - 0.05,
        y: Math.random() * 1.2 - 0.1,
        vx: (Math.random() - 0.5) * 0.00018,
        vy: (Math.random() - 0.5) * 0.00014,
        r: 2 + (n % 3) * 1.1,
        parallax: 0.08 + (n % 5) * 0.045,
        kind: n % 5 === 0 ? 'emerald' : (n % 3 === 0 ? 'amber' : 'gold')
      });
    }

    // 3D-projected floating tilted multi-ring quantum wafers drifting smoothly behind scrolled sections
    var wafers3D = [
      { cx: 0.10, cy: 0.30, r: 155, tiers: 3, tilt: 0.42, speed: 0.24, p: 0.17 },
      { cx: 0.90, cy: 0.60, r: 195, tiers: 3, tilt: -0.38, speed: -0.19, p: 0.22 },
      { cx: 0.86, cy: 0.16, r: 115, tiers: 2, tilt: 0.34, speed: 0.28, p: 0.13 },
      { cx: 0.14, cy: 0.80, r: 135, tiers: 2, tilt: -0.45, speed: -0.22, p: 0.19 }
    ];

    function draw3DWafers(cx, cy, w, t, isDark) {
      var goldStroke = isDark ? 'rgba(218, 178, 108, 0.26)' : 'rgba(180, 138, 70, 0.22)';
      var amberStroke = isDark ? 'rgba(224, 106, 59, 0.24)' : 'rgba(226, 88, 34, 0.24)';
      var fillWash = isDark ? 'rgba(218, 178, 108, 0.045)' : 'rgba(226, 88, 34, 0.032)';
      var spineStroke = isDark ? 'rgba(205, 198, 185, 0.18)' : 'rgba(130, 124, 112, 0.18)';

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(w.tilt + Math.sin(t * 0.35) * 0.08);

      // Subtle central vertical 3D axis spine connecting tapered discs
      var span = (w.tiers - 1) * 28;
      ctx.strokeStyle = spineStroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -span * 0.65);
      ctx.lineTo(0, span * 0.65);
      ctx.stroke();

      for (var tier = 0; tier < w.tiers; tier++) {
        var scale = 1 - tier * 0.24;
        var rad = w.r * scale;
        var yOff = (tier - (w.tiers - 1) / 2) * 32;
        var perspY = rad * (0.34 + Math.sin(t * 0.4 + tier) * 0.05);

        ctx.save();
        ctx.translate(0, yOff);

        // Soft frosted disc wash
        ctx.fillStyle = fillWash;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, perspY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 3D rim
        ctx.strokeStyle = tier === 1 ? amberStroke : goldStroke;
        ctx.lineWidth = tier === 0 ? 1.25 : 1;
        ctx.setLineDash(tier === 1 ? [6, 8] : []);
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, perspY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Orbiting 3D satellite bead along the ellipse perimeter
        var ang = t * w.speed * (tier % 2 === 0 ? 1 : -1.2) + tier * 2.1;
        var bx = Math.cos(ang) * rad;
        var by = Math.sin(ang) * perspY;
        ctx.fillStyle = tier === 0
          ? (isDark ? 'rgba(46, 201, 127, 0.72)' : 'rgba(28, 138, 86, 0.62)')
          : (isDark ? 'rgba(224, 106, 59, 0.72)' : 'rgba(194, 78, 36, 0.58)');
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.restore();
    }

    var startT = performance.now();
    (function drawAmbient(now) {
      requestAnimationFrame(drawAmbient);
      var t = (now - startT) * 0.001;
      smoothScroll += (scrollY - smoothScroll) * 0.08;

      ctx.clearRect(0, 0, aw, ah);

      var heroFade = Math.min(1, Math.max(0, (smoothScroll - ah * 0.35) / (ah * 0.55)));
      if (heroFade <= 0.01) return;

      var isDark = currentTheme === 'dark';
      ctx.save();
      ctx.globalAlpha = heroFade;

      // 1. 3D-projected tapered quantum wafer clusters along outer margins
      for (var wi = 0; wi < wafers3D.length; wi++) {
        var wf = wafers3D[wi];
        var wx = wf.cx * aw + (mouseX > 0 ? (mouseX / aw - 0.5) * -32 * wf.p * 4 : 0);
        var wy = ((wf.cy * ah - smoothScroll * wf.p) % (ah + wf.r * 2.2) + (ah + wf.r * 2.2)) % (ah + wf.r * 2.2) - wf.r * 1.1;
        draw3DWafers(wx, wy, wf, t, isDark);
      }

      // 2. Floating constellation nodes + mouse-reactive hairline filaments
      var screenPts = [];
      for (var i = 0; i < nodes.length; i++) {
        var nd = nodes[i];
        nd.x = (nd.x + nd.vx + 1.2) % 1.2;
        nd.y = (nd.y + nd.vy + 1.2) % 1.2;
        var px = (nd.x - 0.1) * aw;
        var py = (((nd.y - 0.1) * ah - smoothScroll * nd.parallax) % (ah + 120) + (ah + 120)) % (ah + 120) - 60;

        if (mouseX > 0) {
          var dx = px - mouseX;
          var dy = py - mouseY;
          var dist = Math.hypot(dx, dy);
          if (dist < 170 && dist > 1) {
            var push = (1 - dist / 170) * 18;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }
        screenPts.push({ x: px, y: py, nd: nd });
      }

      ctx.lineWidth = 0.8;
      for (var a = 0; a < screenPts.length; a++) {
        for (var b = a + 1; b < screenPts.length; b++) {
          var d = Math.hypot(screenPts[a].x - screenPts[b].x, screenPts[a].y - screenPts[b].y);
          if (d < 195) {
            var alpha = ((1 - d / 195) * (isDark ? 0.24 : 0.18)).toFixed(3);
            ctx.strokeStyle = isDark ? 'rgba(218, 178, 108, ' + alpha + ')' : 'rgba(169, 131, 68, ' + alpha + ')';
            ctx.beginPath();
            ctx.moveTo(screenPts[a].x, screenPts[a].y);
            ctx.lineTo(screenPts[b].x, screenPts[b].y);
            ctx.stroke();
          }
        }
        if (mouseX > 0) {
          var dm = Math.hypot(screenPts[a].x - mouseX, screenPts[a].y - mouseY);
          if (dm < 190) {
            var mAlpha = ((1 - dm / 190) * (isDark ? 0.3 : 0.22)).toFixed(3);
            ctx.strokeStyle = isDark ? 'rgba(224, 106, 59, ' + mAlpha + ')' : 'rgba(226, 88, 34, ' + mAlpha + ')';
            ctx.beginPath();
            ctx.moveTo(screenPts[a].x, screenPts[a].y);
            ctx.lineTo(mouseX, mouseY);
            ctx.stroke();
          }
        }
      }

      for (var k = 0; k < screenPts.length; k++) {
        var sp = screenPts[k];
        ctx.fillStyle = sp.nd.kind === 'emerald'
          ? (isDark ? '#2ec97f' : '#1c8a56')
          : (sp.nd.kind === 'amber' ? (isDark ? '#e06a3b' : '#e25822') : (isDark ? '#cfa968' : '#b48a46'));
        ctx.globalAlpha = heroFade * (isDark ? 0.56 : 0.45);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.nd.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    })(startT);
  }

  /* =========================================================
     Interactive 60fps Dotted 3D Globe in Contact Footer
     Fibonacci dot sphere with stylized world landmasses,
     Signal Orange & Emerald global connection arcs, drag-to-spin,
     and instant Light White / Smoked Obsidian theme sync.
     ========================================================= */
  var globeCanvas = $('#footerGlobeCanvas');
  var footerMonument = $('#footerMonument');
  if (globeCanvas && footerMonument) {
    var gctx = globeCanvas.getContext('2d');
    var gw = 0, gh = 0, gdpr = Math.min(window.devicePixelRatio || 1, 1.5);

    function resizeGlobe() {
      var rect = footerMonument.getBoundingClientRect();
      gw = Math.max(300, Math.floor(rect.width));
      gh = Math.max(320, Math.floor(rect.height));
      globeCanvas.width = Math.floor(gw * gdpr);
      globeCanvas.height = Math.floor(gh * gdpr);
      gctx.setTransform(gdpr, 0, 0, gdpr, 0, 0);
    }
    resizeGlobe();
    window.addEventListener('resize', resizeGlobe);

    // Stylized continental landmass blobs (lat/lon in degrees) for recognizable dotted globe relief
    var landBlobs = [
      // North America
      { lat: 46, lon: -104, rLat: 19, rLon: 26 },
      { lat: 24, lon: -102, rLat: 11, rLon: 12 },
      { lat: 60, lon: -138, rLat: 10, rLon: 16 },
      // South America
      { lat: -12, lon: -58, rLat: 20, rLon: 15 },
      { lat: -36, lon: -65, rLat: 15, rLon: 8 },
      // Europe
      { lat: 50, lon: 14, rLat: 13, rLon: 19 },
      { lat: 62, lon: 22, rLat: 9, rLon: 16 },
      // Africa
      { lat: 12, lon: 18, rLat: 18, rLon: 22 },
      { lat: -16, lon: 24, rLat: 17, rLon: 13 },
      // Asia & South Asia
      { lat: 52, lon: 88, rLat: 19, rLon: 44 },
      { lat: 26, lon: 82, rLat: 16, rLon: 18 },
      { lat: 16, lon: 105, rLat: 12, rLon: 16 },
      { lat: 36, lon: 138, rLat: 7, rLon: 6 },
      // Australia
      { lat: -25, lon: 134, rLat: 12, rLon: 18 }
    ];

    function isLand(latDeg, lonDeg) {
      for (var i = 0; i < landBlobs.length; i++) {
        var b = landBlobs[i];
        var dLat = (latDeg - b.lat) / b.rLat;
        var dLon = (lonDeg - b.lon) / b.rLon;
        if (dLat * dLat + dLon * dLon <= 1.0) return true;
      }
      return false;
    }

    function latLonToVec(latDeg, lonDeg) {
      var lat = latDeg * Math.PI / 180;
      var lon = lonDeg * Math.PI / 180;
      return {
        x: Math.cos(lat) * Math.sin(lon),
        y: -Math.sin(lat),
        z: Math.cos(lat) * Math.cos(lon)
      };
    }

    // Generate 960 evenly spaced Fibonacci sphere dots
    var globeDots = [];
    var dotTotal = 960;
    var goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (var d = 0; d < dotTotal; d++) {
      var y = 1 - (d / (dotTotal - 1)) * 2;
      var radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      var theta = goldenAngle * d;
      var x = Math.cos(theta) * radiusAtY;
      var z = Math.sin(theta) * radiusAtY;
      var latDeg = Math.asin(-y) * (180 / Math.PI);
      var lonDeg = Math.atan2(x, z) * (180 / Math.PI);
      var land = isLand(latDeg, lonDeg);
      globeDots.push({ x: x, y: y, z: z, land: land });
    }

    // Global connection hubs radiating from Sri Lanka (Colombo) to worldwide client hubs
    var homeHub = { lat: 6.9, lon: 79.9, name: 'LK', isHome: true };
    var remoteHubs = [
      { lat: 51.5, lon: -0.1 },   // London
      { lat: 37.7, lon: -122.4 }, // San Francisco
      { lat: 40.7, lon: -74.0 },  // New York
      { lat: 1.35, lon: 103.8 },  // Singapore
      { lat: 35.6, lon: 139.7 },  // Tokyo
      { lat: -33.8, lon: 151.2 }  // Sydney
    ];
    var hubVecs = [latLonToVec(homeHub.lat, homeHub.lon)].concat(
      remoteHubs.map(function (h) { return latLonToVec(h.lat, h.lon); })
    );

    // Precompute elevated great-circle arc sample points from Sri Lanka to each hub
    var globeArcs = remoteHubs.map(function (h, idx) {
      var v0 = hubVecs[0];
      var v1 = hubVecs[idx + 1];
      var pts = [];
      var steps = 28;
      for (var s = 0; s <= steps; s++) {
        var u = s / steps;
        var lx = v0.x + (v1.x - v0.x) * u;
        var ly = v0.y + (v1.y - v0.y) * u;
        var lz = v0.z + (v1.z - v0.z) * u;
        var len = Math.hypot(lx, ly, lz) || 1;
        var lift = 1 + Math.sin(u * Math.PI) * 0.22;
        pts.push({ x: (lx / len) * lift, y: (ly / len) * lift, z: (lz / len) * lift });
      }
      return { pts: pts, phase: idx * 0.17, emerald: idx % 2 === 1 };
    });

    // Drag-to-spin interaction on footer monument
    var gRotY = -1.35; // Start facing Asia / Europe / global arc
    var gRotX = 0.24;
    var gVelY = 0.0028;
    var gDragging = false;
    var gLastX = 0;
    var gInView = false;

    footerMonument.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button')) return;
      gDragging = true;
      gLastX = e.clientX;
    });
    window.addEventListener('pointermove', function (e) {
      if (!gDragging) return;
      var dx = e.clientX - gLastX;
      gRotY += dx * 0.0065;
      gVelY = dx * 0.0022;
      gLastX = e.clientX;
    }, { passive: true });
    window.addEventListener('pointerup', function () { gDragging = false; });
    window.addEventListener('pointercancel', function () { gDragging = false; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        gInView = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(footerMonument);
    } else {
      gInView = true;
    }

    function projectPt(v, cx, cy, R, cosY, sinY, cosX, sinX) {
      var x1 = v.x * cosY + v.z * sinY;
      var z1 = -v.x * sinY + v.z * cosY;
      var y2 = v.y * cosX - z1 * sinX;
      var z2 = v.y * sinX + z1 * cosX;
      return { sx: cx + x1 * R, sy: cy + y2 * R, z: z2 };
    }

    var gStart = performance.now();
    (function drawGlobe(now) {
      requestAnimationFrame(drawGlobe);
      if (!gInView) return;

      var t = (now - gStart) * 0.001;
      if (!gDragging && !reduceMotion) {
        gVelY += (0.0028 - gVelY) * 0.04;
        gRotY += gVelY;
      }

      gctx.clearRect(0, 0, gw, gh);

      var isDark = currentTheme === 'dark';
      var R = Math.min(gw * 0.42, gh * 0.88, 370);
      var cx = gw * 0.5;
      var cy = gh * 0.96; // Monumental dome rising smoothly from the bottom edge!

      // Soft warm atmospheric glow behind the rising dotted globe
      var glow = gctx.createRadialGradient(cx, cy - R * 0.2, R * 0.1, cx, cy - R * 0.1, R * 1.25);
      if (isDark) {
        glow.addColorStop(0, 'rgba(224, 106, 59, 0.2)');
        glow.addColorStop(0.55, 'rgba(207, 169, 104, 0.08)');
        glow.addColorStop(1, 'rgba(17, 16, 15, 0)');
      } else {
        glow.addColorStop(0, 'rgba(226, 88, 34, 0.14)');
        glow.addColorStop(0.55, 'rgba(180, 138, 70, 0.07)');
        glow.addColorStop(1, 'rgba(248, 247, 244, 0)');
      }
      gctx.fillStyle = glow;
      gctx.fillRect(0, 0, gw, gh);

      // Subtle outer atmospheric silhouette rim
      gctx.strokeStyle = isDark ? 'rgba(207, 169, 104, 0.22)' : 'rgba(180, 138, 70, 0.24)';
      gctx.lineWidth = 1.2;
      gctx.beginPath();
      gctx.arc(cx, cy, R, Math.PI, 0);
      gctx.stroke();

      var cosY = Math.cos(gRotY), sinY = Math.sin(gRotY);
      var cosX = Math.cos(gRotX), sinX = Math.sin(gRotX);

      // Draw dotted 3D sphere (back dots faint, front land dots crisp & tactile)
      for (var i = 0; i < globeDots.length; i++) {
        var dot = globeDots[i];
        var p = projectPt(dot, cx, cy, R, cosY, sinY, cosX, sinX);
        if (p.sy > gh + 8) continue;
        var depth = (p.z + 1) * 0.5; // 0 = far back, 1 = front

        if (dot.land) {
          var alpha = 0.14 + depth * 0.72;
          gctx.fillStyle = isDark
            ? 'rgba(242, 239, 233, ' + alpha.toFixed(3) + ')'
            : 'rgba(22, 21, 19, ' + alpha.toFixed(3) + ')';
          var rDot = 1.15 + depth * 1.55;
          gctx.beginPath();
          gctx.arc(p.sx, p.sy, rDot, 0, Math.PI * 2);
          gctx.fill();
        } else if (depth > 0.25) {
          var oAlpha = (depth - 0.25) * (isDark ? 0.34 : 0.3);
          gctx.fillStyle = isDark
            ? 'rgba(207, 169, 104, ' + oAlpha.toFixed(3) + ')'
            : 'rgba(169, 131, 68, ' + oAlpha.toFixed(3) + ')';
          gctx.beginPath();
          gctx.arc(p.sx, p.sy, 0.85 + depth * 0.55, 0, Math.PI * 2);
          gctx.fill();
        }
      }

      // Draw glowing Signal Orange & Phosphor Emerald great-circle arcs + traveling pulses
      for (var a = 0; a < globeArcs.length; a++) {
        var arc = globeArcs[a];
        gctx.beginPath();
        var started = false;
        var projArc = [];
        for (var s = 0; s < arc.pts.length; s++) {
          var ap = projectPt(arc.pts[s], cx, cy, R, cosY, sinY, cosX, sinX);
          projArc.push(ap);
          if (ap.z > -0.15) {
            if (!started) { gctx.moveTo(ap.sx, ap.sy); started = true; }
            else { gctx.lineTo(ap.sx, ap.sy); }
          } else {
            started = false;
          }
        }
        gctx.strokeStyle = arc.emerald
          ? (isDark ? 'rgba(46, 201, 127, 0.42)' : 'rgba(28, 138, 86, 0.38)')
          : (isDark ? 'rgba(224, 106, 59, 0.46)' : 'rgba(226, 88, 34, 0.42)');
        gctx.lineWidth = 1.3;
        gctx.stroke();

        // Traveling signal pulse along the arc
        if (!reduceMotion) {
          var u = (t * 0.32 + arc.phase) % 1;
          var idxF = Math.min(projArc.length - 1, Math.floor(u * (projArc.length - 1)));
          var pulsePt = projArc[idxF];
          if (pulsePt && pulsePt.z > 0) {
            gctx.fillStyle = arc.emerald ? '#2ec97f' : '#e25822';
            gctx.beginPath();
            gctx.arc(pulsePt.sx, pulsePt.sy, 3.2, 0, Math.PI * 2);
            gctx.fill();
          }
        }
      }

      // Draw crisp glowing hub markers on front hemisphere
      for (var h = 0; h < hubVecs.length; h++) {
        var hp = projectPt(hubVecs[h], cx, cy, R, cosY, sinY, cosX, sinX);
        if (hp.z < 0 || hp.sy > gh + 6) continue;
        var isOrigin = h === 0;
        gctx.fillStyle = isOrigin ? '#1c8a56' : '#e25822';
        gctx.beginPath();
        gctx.arc(hp.sx, hp.sy, isOrigin ? 4.4 : 3.0, 0, Math.PI * 2);
        gctx.fill();

        if (isOrigin) {
          var ringR = 6 + ((t * 14) % 16);
          var ringA = Math.max(0, 1 - (ringR - 6) / 16) * 0.6;
          gctx.strokeStyle = 'rgba(28, 138, 86, ' + ringA.toFixed(3) + ')';
          gctx.lineWidth = 1.3;
          gctx.beginPath();
          gctx.arc(hp.sx, hp.sy, ringR, 0, Math.PI * 2);
          gctx.stroke();
        }
      }
    })(gStart);
  }
})();
