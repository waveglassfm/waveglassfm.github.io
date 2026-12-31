(() => {
  const $ = (q) => document.querySelector(q), make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage[k] || 'null'); localStorage[k] = JSON.stringify(v); } catch { return null; } };

  // Bottom sheets
  function sheet(id, title) {
    const d = make(`<dialog class="sheet" id="${id}"><div class="grab"></div><div class="top"><b>${title}</b><button type="button" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><div class="body"></div></dialog>`);
    d.onclick = (e) => { if (e.target === d || e.target.closest('.top button')) d.close(); };
    document.body.append(d); return d;
  }

  // One filter button replaces the two rows of pills
  const filters = sheet('filterSheet', 'Filters'), search = $('#searchInput').parentElement;
  filters.querySelector('.body').append($('#discoverFilters'));
  const fbtn = make('<button id="filterBtn" type="button" aria-label="Filter by country and genre"><i class="fa-solid fa-sliders"></i><span></span></button>');
  search.append(fbtn); fbtn.onclick = () => filters.showModal();
  filters.addEventListener('click', (e) => { if (e.target.closest('#countryChips button, #genreChips button')) setTimeout(() => filters.close(), 180); }, true);
  $('#countrySelect').addEventListener('change', () => filters.close());

  // Sliding highlight under the three tabs
  const tabs = [...document.querySelectorAll('[data-tab]')], bar = tabs[0].parentElement, glide = make('<span id="glide"></span>');
  bar.classList.add('tabs'); bar.prepend(glide);
  let current = 'discover';
  const place = () => { const b = bar.querySelector(`[data-tab="${current}"]`); glide.style.width = b.offsetWidth + 'px'; glide.style.transform = `translateX(${b.offsetLeft}px)`; tabs.forEach((t) => t.classList.toggle('on', t === b)); fbtn.hidden = current !== 'discover'; };
  const baseTab = switchTab;
  switchTab = (t) => { baseTab(t); current = t; place(); };
  addEventListener('resize', place); document.fonts.ready.then(place); place();

  // Cards rise in one after another
  const grid = $('#stationGrid');
  let seen = '';
  new MutationObserver(() => {
    const names = [...grid.children].map((c) => c.querySelector('h3, h4')?.textContent.trim() || c.textContent.slice(0, 30)).join('|');
    if (names === seen) return; seen = names;
    [...grid.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(18px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: Math.min(i, 10) * 45, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' }));
  }).observe(grid, { childList: true });
  audio.addEventListener('playing', () => document.body.classList.add('live'));
  ['pause', 'error', 'emptied'].forEach((n) => audio.addEventListener(n, () => document.body.classList.remove('live')));

  // Explore: sunrise radio, tuning dial, listening passport
  const ex = sheet('exploreSheet', 'Explore'), body = ex.querySelector('.body');
  const header = $('#btnTheme').parentElement, exBtn = make('<button type="button" id="exploreBtn" aria-label="Explore"><i class="fa-solid fa-wand-magic-sparkles"></i></button>');
  header.insertBefore(exBtn, $('#btnTheme'));
  const ZONES = { LK: 'Asia/Colombo', IN: 'Asia/Kolkata', JP: 'Asia/Tokyo', AU: 'Australia/Sydney', NZ: 'Pacific/Auckland', CN: 'Asia/Shanghai', TH: 'Asia/Bangkok', AE: 'Asia/Dubai', KE: 'Africa/Nairobi', GR: 'Europe/Athens', ZA: 'Africa/Johannesburg', DE: 'Europe/Berlin', FR: 'Europe/Paris', GB: 'Europe/London', PT: 'Europe/Lisbon', BR: 'America/Sao_Paulo', AR: 'America/Argentina/Buenos_Aires', US: 'America/New_York', CO: 'America/Bogota', MX: 'America/Mexico_City', CA: 'America/Vancouver' };
  const country = new Intl.DisplayNames(['en'], { type: 'region' });
  const clock = (z) => new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit' }).format(new Date());
  const minutes = (z) => { const [h, m] = clock(z).split(':').map(Number); return h * 60 + m; };

  function menu() {
    const stamps = store('wg_passport') || {};
    body.innerHTML = `<button type="button" class="feature" data-x="sunrise"><i class="fa-solid fa-sun"></i><span><b>Chase the sunrise</b><small>Hear a place where the morning is happening now</small></span></button>
      <button type="button" class="feature" data-x="dial"><i class="fa-solid fa-gauge-high"></i><span><b>Tuning dial</b><small>Turn through this list like an old radio</small></span></button>
      <button type="button" class="feature" data-x="passport"><i class="fa-solid fa-passport"></i><span><b>Listening passport</b><small>${Object.keys(stamps).length} countries heard so far</small></span></button><p id="exNote" role="status"></p>`;
  }
  exBtn.onclick = () => { menu(); ex.showModal(); };

  async function sunrise() {
    const note = $('#exNote'); note.textContent = 'Looking for the sunrise…';
    // Countries ordered by how close their clock is to 7 am
    const order = Object.entries(ZONES).sort((a, b) => Math.abs(minutes(a[1]) - 420) - Math.abs(minutes(b[1]) - 420));
    for (const [code, zone] of order.slice(0, 4)) {
      try {
        const r = await fetch(`https://de1.api.radio-browser.info/json/stations/search?countrycode=${code}&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=15`, { signal: AbortSignal.timeout(8000) });
        const list = (await r.json()).filter((s) => s.url_resolved);
        if (!list.length) continue;
        const s = list[Math.floor(Math.random() * list.length)];
        currentList = list; playStation(s);
        note.textContent = `It’s ${clock(zone)} in ${country.of(code)}. Tuning to ${s.name}.`;
        return;
      } catch {}
    }
    note.textContent = 'Couldn’t reach the station directory. Check your connection.';
  }

  let ac;
  function hiss() {
    ac ||= new AudioContext(); ac.resume();
    const buf = ac.createBuffer(1, ac.sampleRate * 0.18, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.12 * (1 - i / d.length);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 2200; src.buffer = buf; src.connect(f).connect(ac.destination); src.start();
  }
  function dial() {
    const list = currentList.slice(0, 40);
    if (!list.length) { $('#exNote').textContent = 'There are no stations in this list yet.'; return; }
    body.innerHTML = `<div id="dialName"></div><div id="dialScale"><i></i></div><input id="dialRange" type="range" min="0" max="${list.length - 1}" value="0" aria-label="Tune"><small class="center">Slide, then let go to listen</small>`;
    const range = $('#dialRange'), show = () => { const s = list[+range.value]; $('#dialName').textContent = s.name; $('#dialScale i').style.left = (list.length > 1 ? +range.value / (list.length - 1) : 0.5) * 100 + '%'; };
    range.oninput = () => { show(); hiss(); navigator.vibrate?.(8); };
    range.onchange = () => { const s = list[+range.value]; if (currentStation?.stationuuid !== s.stationuuid) playStation(s); };
    show();
  }
  function passport() {
    const stamps = Object.entries(store('wg_passport') || {});
    body.innerHTML = stamps.length ? '<div class="stamps">' + stamps.map(([c, v], i) => `<div style="--r:${(i % 5) * 3 - 6}deg"><b>${/^[A-Z]{2}$/.test(c) ? c : ''}</b><small>${/^[A-Z]{2}$/.test(c) ? country.of(c) : ''}</small><small>${/^\d{4}-\d\d-\d\d$/.test(v) ? v : ''}</small></div>`).join('') + '</div>' : '<p class="center">Play a station to collect your first stamp.</p>';
  }
  body.onclick = (e) => { const x = e.target.closest('[data-x]')?.dataset.x; if (x) ({ sunrise, dial, passport })[x](); };
  audio.addEventListener('playing', () => {
    const c = currentStation?.countrycode?.toUpperCase(); if (!/^[A-Z]{2}$/.test(c || '')) return;
    const stamps = store('wg_passport') || {}; if (!stamps[c]) { stamps[c] = new Date().toLocaleDateString('en-CA'); store('wg_passport', stamps); }
  });
})();
