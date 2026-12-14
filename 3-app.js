/* ============================================================
   صدقة جارية — منطق الموقع
   لا مكتبات خارجية، لا تتبّع، كل الحفظ في هذا الجهاز فقط.
   ============================================================ */
(function () {
  'use strict';

  var AR = '٠١٢٣٤٥٦٧٨٩';
  function toAr(v) { return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function fromAr(s) { return String(s).replace(/[٠-٩]/g, function (d) { return String(AR.indexOf(d)); }); }
  function $(sel, root) { return (root || document).querySelector(sel); }

  var store = {
    get: function (k, def) {
      try { var v = localStorage.getItem('sadaqa.' + k); return v === null ? def : JSON.parse(v); }
      catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem('sadaqa.' + k, JSON.stringify(v)); } catch (e) {}
    }
  };
  function buzz(pattern) {
    try { if (navigator.vibrate) { navigator.vibrate(pattern); } } catch (e) {}
  }

  /* ---------------- الإهداء (من config.js) ---------------- */
  var cfg = window.SADAQA || {};
  if (cfg.dedication) { $('#dedication-text').textContent = cfg.dedication; }
  if (cfg.invite) { $('#invite-text').textContent = cfg.invite; }
  if (cfg.siteTitle) { document.title = cfg.siteTitle; }

  /* ---------------- التنقل ---------------- */
  var VIEWS = {
    home: 'view-home', tasbih: 'view-tasbih', adhkar: 'view-adhkar',
    quran: 'view-quran', reader: 'view-reader', khatma: 'view-khatma'
  };
  var TAB_OF = { home: 'home', tasbih: 'tasbih', adhkar: 'adhkar', quran: 'quran', reader: 'quran', khatma: 'khatma' };
  var current = 'home';

  function route() {
    var raw = (location.hash || '#/home').replace(/^#\/?/, '') || 'home';
    var parts = raw.split('/');
    var name = VIEWS[parts[0]] ? parts[0] : 'home';
    var param = parts[1];

    if (parts[0] === 'quran' && param) { name = 'reader'; }

    if (name === 'reader') {
      if (!param) { location.replace('#/quran'); return; }
      show('reader');
      openSurah(parseInt(param, 10));
    } else {
      show(name);
      if (name === 'quran') { renderSurahList(); }
      if (name === 'khatma') { renderKhatma(); }
    }
    window.scrollTo(0, 0);
  }

  function show(name) {
    Object.keys(VIEWS).forEach(function (k) {
      var el = document.getElementById(VIEWS[k]);
      if (el) { el.hidden = (k !== name); }
    });
    current = name;
    var tab = TAB_OF[name] || 'home';
    document.querySelectorAll('.tabbar a').forEach(function (a) {
      if (a.dataset.tab === tab) { a.setAttribute('aria-current', 'page'); }
      else { a.removeAttribute('aria-current'); }
    });
  }

  window.addEventListener('hashchange', route);

  /* ---------------- المسبحة ---------------- */
  var PHRASES = [
    { id: 'subhan', text: 'سبحان الله' },
    { id: 'hamd', text: 'الحمد لله' },
    { id: 'akbar', text: 'الله أكبر' },
    { id: 'tahlil', text: 'لا إله إلا الله' },
    { id: 'istighfar', text: 'أستغفر الله' },
    { id: 'salah', text: 'اللهم صلِّ على نبينا محمد' },
    { id: 'free', text: 'ذكر حر' }
  ];
  var TARGETS = [{ v: 33, t: '٣٣' }, { v: 100, t: '١٠٠' }, { v: 1000, t: '١٠٠٠' }, { v: 0, t: 'بلا حد' }];

  var tasbih = store.get('tasbih', { phrase: 'subhan', target: 33, counts: {}, total: 0 });
  if (!tasbih.counts) { tasbih.counts = {}; }
  if (typeof tasbih.total !== 'number') { tasbih.total = 0; }

  var RING_R = 118, RING_C = 2 * Math.PI * RING_R;

  function phraseOf(id) {
    for (var i = 0; i < PHRASES.length; i++) { if (PHRASES[i].id === id) { return PHRASES[i]; } }
    return PHRASES[0];
  }

  function renderPhrases() {
    var box = $('#phrases');
    box.innerHTML = '';
    PHRASES.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = p.text;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(p.id === tasbih.phrase));
      b.addEventListener('click', function () {
        tasbih.phrase = p.id;
        store.set('tasbih', tasbih);
        renderPhrases(); renderTasbih();
      });
      box.appendChild(b);
    });
  }

  function renderTargets() {
    var box = $('#targets');
    box.innerHTML = '';
    TARGETS.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = t.t;
      b.setAttribute('aria-selected', String(t.v === tasbih.target));
      b.addEventListener('click', function () {
        tasbih.target = t.v;
        store.set('tasbih', tasbih);
        renderTargets(); renderTasbih();
      });
      box.appendChild(b);
    });
  }

  function renderTasbih() {
    var p = phraseOf(tasbih.phrase);
    var n = tasbih.counts[p.id] || 0;
    $('#counter-phrase').textContent = p.text;
    $('#counter-value').textContent = toAr(n);
    $('#counter-target').textContent = tasbih.target ? ('من ' + toAr(tasbih.target)) : 'بلا حد';
    $('#tasbih-total').textContent = 'مجموع تسبيحاتك في هذا الجهاز: ' + toAr(tasbih.total);

    var ring = $('#ring-fg');
    ring.style.strokeDasharray = RING_C;
    var pct = tasbih.target ? Math.min(n / tasbih.target, 1) : 0;
    ring.style.strokeDashoffset = RING_C * (1 - pct);
    ring.style.stroke = pct >= 1 ? '#1C5A45' : '#B08A3E';
  }

  $('#tap-area').addEventListener('click', function () {
    var p = phraseOf(tasbih.phrase);
    var n = (tasbih.counts[p.id] || 0) + 1;
    tasbih.counts[p.id] = n;
    tasbih.total = (tasbih.total || 0) + 1;
    store.set('tasbih', tasbih);
    renderTasbih();
    if (tasbih.target && n === tasbih.target) { buzz([28, 70, 28]); }
    else { buzz(11); }
  });

  $('#tasbih-reset').addEventListener('click', function () {
    var p = phraseOf(tasbih.phrase);
    var n = tasbih.counts[p.id] || 0;
    if (n && !window.confirm('تصفير عدّاد «' + p.text + '» من ' + toAr(n) + '؟')) { return; }
    tasbih.counts[p.id] = 0;
    store.set('tasbih', tasbih);
    renderTasbih();
  });

  /* ---------------- الأذكار ---------------- */
  var adhkarData = null, adhkarSection = 'morn-eve';

  function loadAdhkar() {
    if (adhkarData) { return Promise.resolve(adhkarData); }
    return fetch('data-adhkar.json').then(function (r) { return r.json(); }).then(function (d) {
      adhkarData = d; return d;
    });
  }

  function renderAdhkarTabs() {
    if (!adhkarData) { return; }
    var box = $('#adhkar-tabs');
    box.innerHTML = '';
    adhkarData.sections.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = s.title;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(s.id === adhkarSection));
      b.addEventListener('click', function () {
        adhkarSection = s.id;
        renderAdhkarTabs(); renderAdhkar();
      });
      box.appendChild(b);
    });
  }

  function renderAdhkar() {
    var body = $('#adhkar-body');
    body.innerHTML = '';
    var section = null;
    adhkarData.sections.forEach(function (s) { if (s.id === adhkarSection) { section = s; } });
    if (!section) { return; }
    $('#adhkar-note').textContent = section.note || '';
    $('#adhkar-source').textContent = adhkarData.source || '';

    section.groups.forEach(function (g) {
      var wrap = document.createElement('div');
      wrap.className = 'dhikr-group';
      if (section.groups.length > 1) {
        var h = document.createElement('h3');
        h.textContent = g.title;
        wrap.appendChild(h);
      }
      g.items.forEach(function (it) {
        var card = document.createElement('article');
        card.className = 'dhikr';

        var p = document.createElement('p');
        p.className = 'dhikr-text';
        p.textContent = it.text;
        card.appendChild(p);

        var meta = document.createElement('div');
        meta.className = 'dhikr-meta';
        if (it.repeat > 1 && !/مرة|مرات|مائة|مئة/.test(it.text)) {
          var chip = document.createElement('span');
          chip.className = 'repeat';
          chip.textContent = 'تُقال ' + toAr(it.repeat) + ' مرات';
          meta.appendChild(chip);
        }
        var src = document.createElement('p');
        src.className = 'src';
        src.textContent = 'المصدر: حصن المسلم — باب ' + g.title;
        meta.appendChild(src);
        card.appendChild(meta);
        wrap.appendChild(card);
      });
      body.appendChild(wrap);
    });
  }

  function initAdhkar() {
    loadAdhkar().then(function () {
      renderAdhkarTabs();
      renderAdhkar();
    }).catch(function () {
      $('#adhkar-note').textContent = 'تعذّر تحميل الأذكار. تحقّق من الاتصال ثم أعد فتح الصفحة.';
    });
  }

  /* ---------------- القرآن ---------------- */
  var quranData = null, quranPromise = null;

  function loadQuran() {
    if (quranData) { return Promise.resolve(quranData); }
    if (!quranPromise) {
      quranPromise = fetch('data-quran.json').then(function (r) { return r.json(); }).then(function (d) {
        quranData = d; return d;
      });
    }
    return quranPromise;
  }

  function juzOf(surah, ayah) {
    if (!quranData) { return 1; }
    var found = 1;
    quranData.juz.forEach(function (j) {
      var afterStart = surah > j.start[0] || (surah === j.start[0] && ayah >= j.start[1]);
      var beforeEnd = surah < j.end[0] || (surah === j.end[0] && ayah <= j.end[1]);
      if (afterStart && beforeEnd) { found = j.n; }
    });
    return found;
  }

  function renderSurahList() {
    var list = $('#surah-list');
    var q = ($('#surah-search').value || '').trim();
    var qn = fromAr(q).replace(/[^0-9]/g, '');
    list.innerHTML = '<p class="quiet">جارٍ التحميل…</p>';

    loadQuran().then(function (d) {
      list.innerHTML = '';
      var frag = document.createDocumentFragment();
      d.surahs.forEach(function (s) {
        if (q) {
          var hit = s.name.indexOf(q) === 0 || s.name.indexOf('ال' + q) === 0 || s.name.indexOf(q) > -1;
          if (!hit && !(qn && String(s.n) === qn)) { return; }
        }
        var a = document.createElement('a');
        a.className = 'surah';
        a.href = '#/quran/' + s.n;

        var num = document.createElement('span');
        num.className = 'surah-num';
        num.textContent = toAr(s.n);

        var body = document.createElement('span');
        body.className = 'surah-body';
        var nm = document.createElement('span');
        nm.className = 'surah-name';
        nm.textContent = s.name;
        var meta = document.createElement('span');
        meta.className = 'surah-meta';
        meta.textContent = toAr(s.ayahs.length) + ' آية · الجزء ' + toAr(juzOf(s.n, 1));
        body.appendChild(nm); body.appendChild(meta);

        a.appendChild(num); a.appendChild(body);
        frag.appendChild(a);
      });
      list.appendChild(frag);
      renderResume();
    }).catch(function () {
      list.innerHTML = '<p class="quiet">تعذّر تحميل نص القرآن. تحقّق من الاتصال ثم أعد المحاولة.</p>';
    });
  }

  function renderResume() {
    var last = store.get('lastRead', null);
    var btn = $('#resume-btn');
    if (!last || !quranData) { btn.hidden = true; return; }
    var s = quranData.surahs[last - 1];
    if (!s) { btn.hidden = true; return; }
    btn.hidden = false;
    btn.textContent = 'متابعة القراءة: سورة ' + s.name;
    btn.onclick = function () { location.hash = '#/quran/' + last; };
  }

  function openSurah(n) {
    loadQuran().then(function (d) {
      var s = d.surahs[n - 1];
      if (!s) { location.replace('#/quran'); return; }
      store.set('lastRead', n);

      $('#surah-title').textContent = 'سورة ' + s.name;

      var box = $('#mushaf');
      box.innerHTML = '';
      if (n !== 1 && n !== 9) {
        var b = document.createElement('p');
        b.className = 'basmala';
        b.textContent = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
        box.appendChild(b);
      }

      var text = document.createElement('p');
      text.className = 'mushaf-text';
      s.ayahs.forEach(function (ayah, i) {
        var span = document.createElement('span');
        span.className = 'ayah';
        span.appendChild(document.createTextNode(ayah.replace(/^\ufeff/, '') + ' '));
        var vn = document.createElement('span');
        vn.className = 'vnum';
        vn.textContent = '﴿' + toAr(i + 1) + '﴾';
        span.appendChild(vn);
        span.appendChild(document.createTextNode(' '));
        text.appendChild(span);
      });
      box.appendChild(text);

      var prev = $('#prev-surah'), next = $('#next-surah');
      prev.disabled = n <= 1; next.disabled = n >= 114;
      prev.onclick = function () { location.hash = '#/quran/' + (n - 1); };
      next.onclick = function () { location.hash = '#/quran/' + (n + 1); };
    }).catch(function () {
      $('#mushaf').innerHTML = '<p class="quiet">تعذّر تحميل السورة. تحقّق من الاتصال ثم أعد المحاولة.</p>';
    });
  }

  $('#reader-back').addEventListener('click', function () { location.hash = '#/quran'; });
  $('#surah-search').addEventListener('input', renderSurahList);

  var quranSize = store.get('quranSize', 26);
  function applySize() {
    document.documentElement.style.setProperty('--quran-size', quranSize + 'px');
  }
  $('#font-inc').addEventListener('click', function () {
    quranSize = Math.min(quranSize + 2, 38); store.set('quranSize', quranSize); applySize();
  });
  $('#font-dec').addEventListener('click', function () {
    quranSize = Math.max(quranSize - 2, 20); store.set('quranSize', quranSize); applySize();
  });

  /* ---------------- الختمة ---------------- */
  var KRING_C = 2 * Math.PI * 60;
  var khatma = store.get('khatma', { done: [], startedAt: null });
  if (!Array.isArray(khatma.done)) { khatma.done = []; }

  function renderKhatma() {
    loadQuran().then(function (d) {
      var grid = $('#juz-grid');
      grid.innerHTML = '';
      var frag = document.createDocumentFragment();

      d.juz.forEach(function (j) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'juz';
        var done = khatma.done.indexOf(j.n) > -1;
        btn.setAttribute('aria-pressed', String(done));

        var b = document.createElement('b');
        b.textContent = 'الجزء ' + toAr(j.n);
        var small = document.createElement('small');
        var from = d.surahs[j.start[0] - 1].name + ' ' + toAr(j.start[1]);
        var to = d.surahs[j.end[0] - 1].name + ' ' + toAr(j.end[1]);
        small.textContent = from + ' – ' + to;

        btn.appendChild(b); btn.appendChild(small);
        btn.addEventListener('click', function () {
          var i = khatma.done.indexOf(j.n);
          if (i > -1) { khatma.done.splice(i, 1); }
          else { khatma.done.push(j.n); buzz(16); }
          if (!khatma.startedAt) { khatma.startedAt = Date.now(); }
          store.set('khatma', khatma);
          renderKhatma();
        });
        frag.appendChild(btn);
      });
      grid.appendChild(frag);

      var count = khatma.done.length;
      var pct = Math.round(count / 30 * 100);
      $('#khatma-count').textContent = toAr(count) + ' من ٣٠ جزءًا';
      $('#khatma-pct').textContent = toAr(pct) + '٪';
      var ring = $('#kring-fg');
      ring.style.strokeDasharray = KRING_C;
      ring.style.strokeDashoffset = KRING_C * (1 - count / 30);

      var hint = $('#khatma-hint');
      var actions = $('#khatma-actions');
      actions.innerHTML = '';
      if (count >= 30) { hint.textContent = 'تمّت الختمة، تقبّل الله. يمكنك بدء ختمة جديدة لغيرك أو له.'; }
      else {
        var nextJuz = null;
        for (var i = 1; i <= 30; i++) { if (khatma.done.indexOf(i) === -1) { nextJuz = d.juz[i - 1]; break; } }
        hint.textContent = 'اضغط على الجزء الذي أتممته ليُحفظ في هذا الجهاز.';
        if (nextJuz) {
          var link = document.createElement('button');
          link.type = 'button';
          link.className = 'ghost';
          link.style.marginTop = '8px';
          link.textContent = 'اقرأ الجزء ' + toAr(nextJuz.n) + ' من ' + d.surahs[nextJuz.start[0] - 1].name;
          link.onclick = function () { location.hash = '#/quran/' + nextJuz.start[0]; };
          actions.appendChild(link);
        }
      }
    });
  }

  $('#khatma-reset').addEventListener('click', function () {
    if (!window.confirm('بدء ختمة جديدة؟ سيُمسح تقدّمك الحالي في هذا الجهاز.')) { return; }
    khatma = { done: [], startedAt: null };
    store.set('khatma', khatma);
    renderKhatma();
  });

  /* ---------------- البدء ---------------- */
  function boot() {
    applySize();
    renderPhrases();
    renderTargets();
    renderTasbih();
    initAdhkar();
    route();
    // تحميل نص القرآن في وقت الفراغ ليصبح الموقع كاملًا بلا إنترنت
    var prefetch = function () { loadQuran().catch(function () {}); };
    if ('requestIdleCallback' in window) { requestIdleCallback(prefetch, { timeout: 6000 }); }
    else { setTimeout(prefetch, 2500); }
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  boot();
})();
