/* =========================================================
   Fresh Finishes — public site
   Content comes from Supabase (or this browser, in demo mode).
   Owner tools live in admin.js and are only downloaded when
   "/admin" is typed into the booking form's name field.
   ========================================================= */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const LIVE = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const RECOVERY = /type=recovery/.test(location.hash);   // arrived from a "reset password" email
let sb = null;
if (LIVE) {
  for (const url of ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm', 'https://esm.sh/@supabase/supabase-js@2']) {
    try {
      const { createClient } = await import(url);
      // Login lasts only for this browser tab: closing the tab (or tapping ✕) signs you out.
      sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storage: window.sessionStorage, persistSession: true } });
      break;
    } catch (e) { console.error('Could not load Supabase from', url, e); }
  }
}
const ONLINE = LIVE && !!sb;
const OFFLINE = LIVE && !sb;   // configured, but the database library couldn't load

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => '$' + Number(n).toLocaleString();
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const prettyDate = s => fromIso(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const shortDate = s => fromIso(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
const ALL_TIMES = ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'];
const byTime = (a, b) => ALL_TIMES.indexOf(a) - ALL_TIMES.indexOf(b);
const digits = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\D/g, '');
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2400); }

/* ---------- default content (used until the owner saves) ---------- */
const P = (c, ...spots) => spots.map(spot => ({ spot, before: { c }, after: { c } }));
function seedOpenDays() { const o = {}; for (let i = 1; i <= 28; i++) { const d = new Date(TODAY); d.setDate(d.getDate() + i); const w = d.getDay(); if (w === 0 || i % 5 === 3) continue; o[iso(d)] = w === 6 ? ['9:00 AM', '12:00 PM'] : ['8:00 AM', '11:00 AM', '2:00 PM']; } return o; }
const DEFAULT = {
  text: {}, defaultTimes: ['8:00 AM', '11:00 AM', '2:00 PM'], openDays: seedOpenDays(),
  sizes: [{ id: 'car', label: 'Car' }, { id: 'suv', label: 'SUV' }, { id: 'truck', label: 'Truck / Van' }],
  packages: [
    { name: 'Express', desc: 'A quick refresh inside and out.', time: '1–1.5 hrs', prices: { car: 79, suv: 99, truck: 119 }, pop: false, items: ['Foam hand wash & dry', 'Wheels & tire shine', 'Interior vacuum', 'Dash & console wipe-down', 'Windows inside & out'] },
    { name: 'Full Detail', desc: 'Our most-booked deep clean.', time: '3–4 hrs', prices: { car: 199, suv: 239, truck: 269 }, pop: true, items: ['Everything in Express', 'Clay bar decontamination', '6-month paint sealant', 'Carpet & seat shampoo', 'Leather clean & condition'] },
    { name: 'Interior Reset', desc: 'Make the cabin feel new again.', time: '2–3 hrs', prices: { car: 149, suv: 179, truck: 199 }, pop: false, items: ['Deep vacuum incl. trunk', 'Hot-water extraction', 'Steam-cleaned surfaces', 'Leather & vinyl conditioning', 'Odor neutralizer'] },
    { name: 'Ceramic Coating', desc: 'Years of gloss and protection.', time: '1–2 days', prices: { car: 699, suv: 799, truck: 899 }, pop: false, items: ['Full Detail included', '1-step paint correction', '3-year ceramic coating', 'Wheel faces coated', 'Glass coating'] }
  ],
  addons: [{ name: 'Pet hair removal', price: 35 }, { name: 'Engine bay clean', price: 40 }, { name: 'Headlight restoration', price: 60 }, { name: 'Odor / ozone treatment', price: 50 }, { name: 'Ceramic spray sealant', price: 45 }, { name: 'Trim restoration', price: 30 }],
  jobs: [
    { title: '2021 Dodge Charger', pkg: 'Ceramic Coating', date: 'Nov 2026', city: 'Troy', notes: 'Single-stage correction then a 3-year coating. Swirls gone, gloss way up.', pairs: P('#e10600', 'Hood', 'Driver door', 'Front wheel') },
    { title: '2019 Ford F-150', pkg: 'Full Detail', date: 'Nov 2026', city: 'Warren', notes: 'Work truck — mud everywhere. Full interior extraction and paint sealant.', pairs: P('#9a9aa2', 'Driver seat', 'Floor mats', 'Tailgate') },
    { title: '2022 Tesla Model Y', pkg: 'Interior Reset', date: 'Oct 2026', city: 'Novi', notes: 'White seats brought back from jean-dye stains.', pairs: P('#e8e8ea', 'Front seats', 'Rear seats') },
    { title: '2018 BMW 540i', pkg: 'Express', date: 'Oct 2026', city: 'Royal Oak', notes: 'Maintenance wash for a returning customer.', pairs: P('#2a6cff', 'Side profile', 'Wheels') },
    { title: '2020 Jeep Wrangler', pkg: 'Full Detail', date: 'Sep 2026', city: 'Detroit', notes: 'Sand and beach-trip cleanup. Engine bay add-on.', pairs: P('#2fa84f', 'Carpet', 'Engine bay', 'Rear cargo') },
    { title: '2023 Honda Civic Si', pkg: 'Full Detail', date: 'Sep 2026', city: 'Dearborn', notes: 'Clay bar and sealant before winter.', pairs: P('#ffb000', 'Hood', 'Headlights') }
  ],
  reviews: []   // real reviews only: add them in owner mode
};
const site = structuredClone(DEFAULT);   // the live content object (mutated in place)
let booked = [];                          // [{date, time}] slots already taken

/* ---------- data layer ---------- */
const DEMO_KEY = 'ffd_demo_v5';
const demoStore = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || {}; } catch { return {}; } };
const demoWrite = s => localStorage.setItem(DEMO_KEY, JSON.stringify(s));
const demoBookings = () => demoStore().bookings || [];
const demoSaveBookings = list => { const s = demoStore(); s.bookings = list; demoWrite(s); };

/* Returns 'ok', 'empty' (nothing published yet) or 'error'. */
let loadFailed = false;
async function loadContent() {
  if (!LIVE) { const c = demoStore().content; if (c) Object.assign(site, c); return 'ok'; }
  for (let i = 0; ONLINE && i < 2; i++) {
    const { data, error } = await sb.from('site_content').select('data').eq('id', 1).maybeSingle();
    if (!error) {
      if (data?.data || loadFailed) Object.assign(site, structuredClone(DEFAULT), data?.data);
      loadFailed = false;
      return data?.data ? 'ok' : 'empty';
    }
    console.error(error);
  }
  // Never show sample prices, jobs or open days as if they were real.
  loadFailed = true;
  Object.assign(site, { packages: [], addons: [], jobs: [], reviews: [], openDays: {} });
  return 'error';
}
async function loadBooked() {
  if (ONLINE) {
    const { data, error } = await sb.rpc('booked_slots');
    if (error) console.error(error);
    booked = (data || []).map(r => ({ date: r.slot_date, time: r.slot_time }));
  } else if (!OFFLINE) booked = demoBookings().map(b => ({ date: b.date, time: b.time }));
}
async function createBooking(b) {
  if (ONLINE) {
    const { error } = await sb.rpc('create_booking', { p_date: b.date, p_time: b.time, p_name: b.name, p_phone: b.phone, p_vehicle: b.vehicle, p_pkg: b.pkg, p_size: b.size, p_area: b.area, p_addons: b.addons, p_est: b.est });
    // P0001 = a message written for customers in schema.sql; anything else is technical
    if (error) throw new Error(error.code === 'P0001' ? error.message : "We couldn't save your booking. Check your connection and try again, or call or text us.");
  } else if (OFFLINE) {
    throw new Error("Online booking isn't available right now — please call or text us.");
  } else {
    const list = demoBookings();
    if (list.some(x => x.date === b.date && x.time === b.time)) throw new Error('Sorry — that time was just booked. Please pick another.');
    list.push({ ...b, id: Date.now(), status: 'new', created: new Date().toISOString() });
    demoSaveBookings(list);
  }
}

/* ---------- placeholder art until real photos are uploaded ---------- */
const CAR = '<svg viewBox="0 0 200 80" aria-hidden="true"><path d="M12 58c0-8 6-12 14-13l22-4 24-17c6-4 13-6 21-6h34c9 0 17 3 23 9l14 14 18 4c7 2 12 7 12 13v6c0 3-2 5-5 5h-12a17 17 0 0 0-34 0H63a17 17 0 0 0-34 0H17c-3 0-5-2-5-5z" fill="#0a0a0b" stroke="var(--ph-c,#e10600)" stroke-width="1.4"/><path d="M78 26l-20 15h52V22H93c-6 0-11 1-15 4zM116 22v19h46l-12-12c-4-4-10-7-16-7z" fill="rgba(255,255,255,.07)"/><circle cx="46" cy="66" r="12" fill="#111" stroke="#555" stroke-width="3"/><circle cx="142" cy="66" r="12" fill="#111" stroke="#555" stroke-width="3"/></svg>';
function hexA(h, a) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
const safeSrc = s => /^(https:\/\/|data:image\/)/.test(s || '') ? s : '';
function ph(p, dim) {
  p = p || {}; const c = /^#[0-9a-f]{3,6}$/i.test(p.c || '') ? p.c : '#e10600'; const src = safeSrc(p.src);
  return `<div class="ph" style="--ph-c:${c};--ph-glow:${dim ? 'rgba(120,100,80,.15)' : hexA(c, .26)};${dim ? 'filter:grayscale(.7) brightness(.55) sepia(.4)' : ''}">${CAR}${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</div>`;
}
const beforePh = p => ph(p, !p?.src);

/* ---------- editable text ---------- */
function renderText() {
  $$('[data-k]').forEach(el => { const v = site.text[el.dataset.k]; if (v != null && document.activeElement !== el) el.innerHTML = v; });
  $('#footPhone').href = 'tel:' + digits($('#footPhone').textContent);
  setPhoneField();
}

/* ---------- pricing ---------- */
let size = 'car'; const picked = new Set();
function renderSizes() {
  const t = $('#sizeToggle'); t.querySelectorAll('button').forEach(b => b.remove());
  if (!site.sizes.some(s => s.id === size)) size = site.sizes[0]?.id;
  site.sizes.forEach(s => { const b = document.createElement('button'); b.textContent = s.label; b.dataset.id = s.id; b.setAttribute('role', 'tab'); b.onclick = () => { size = s.id; renderPricing(true); }; t.appendChild(b); });
  $('#fSize').innerHTML = site.sizes.map(s => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('');
}
function movePill() { const b = $(`#sizeToggle button[data-id="${size}"]`); if (!b) return; $$('#sizeToggle button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); const p = $('#sizePill'); p.style.left = b.offsetLeft + 'px'; p.style.width = b.offsetWidth + 'px'; }
function renderPricing(anim) {
  movePill();
  $('#pkgs').innerHTML = site.packages.map((p, i) => `
    <div class="pkg coat ${p.pop ? 'pop' : ''}">${p.pop ? '<div class="tag">Most popular</div>' : ''}
      <h3>${esc(p.name)}</h3><div class="desc">${esc(p.desc)}</div>
      <div class="price"><sup>$</sup><span class="${anim ? 'flip' : ''}">${esc(p.prices[size] ?? '—')}</span></div>
      <div class="time"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${esc(p.time)}</div>
      <ul>${p.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <button class="btn ${p.pop ? 'btn-red' : 'btn-ghost'}" onclick="choosePkg(${i})">Select ${esc(p.name)}</button>
    </div>`).join('');
  if (loadFailed) $('#pkgs').innerHTML = '<div class="no-times">Prices couldn\'t load right now. Please refresh the page, or call or text us.</div>';
  $('#addons').innerHTML = site.addons.map((a, i) => `<div class="addon ${picked.has(i) ? 'on' : ''}" role="checkbox" tabindex="0" aria-checked="${picked.has(i)}" onclick="toggleAddon(${i})" onkeydown="if(event.key===' '||event.key==='Enter'){event.preventDefault();toggleAddon(${i})}"><div class="addon-l"><div class="chk"></div>${esc(a.name)}</div><b>+${money(a.price)}</b></div>`).join('');
  const cur = $('#qPkg').value;
  const opts = site.packages.map((p, i) => `<option value="${i}">${esc(p.name)} — ${money(p.prices[size] ?? 0)}</option>`).join('');
  $('#qPkg').innerHTML = opts; $('#fPkg').innerHTML = opts;
  const v = cur && site.packages[cur] ? cur : String(Math.max(0, site.packages.findIndex(p => p.pop)));
  $('#qPkg').value = v; $('#fPkg').value = v; $('#fSize').value = size;
  renderQuote();
}
function estimate(pi, sz) { const p = site.packages[pi]; if (!p) return 0; let t = +(p.prices[sz] || 0); picked.forEach(i => { if (site.addons[i]) t += +site.addons[i].price; }); return t; }
function renderQuote() {
  const p = site.packages[$('#qPkg').value]; if (!p) return;
  let lines = `<div><span>${esc(p.name)} · ${esc(site.sizes.find(s => s.id === size)?.label)}</span><span>${money(p.prices[size] || 0)}</span></div>`;
  picked.forEach(i => { const a = site.addons[i]; if (a) lines += `<div><span>+ ${esc(a.name)}</span><span>${money(a.price)}</span></div>`; });
  $('#qLines').innerHTML = lines; animateNum($('#qTotal'), estimate($('#qPkg').value, size)); updateBkSummary();
}
function animateNum(el, to) { const from = +(el.dataset.v || 0); el.dataset.v = to; const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 450); el.textContent = money(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); })(t0); }
window.toggleAddon = i => { picked.has(i) ? picked.delete(i) : picked.add(i); renderPricing(); };
window.choosePkg = i => { $('#qPkg').value = i; $('#fPkg').value = i; renderQuote(); $('.quote').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
$('#qPkg').onchange = () => { $('#fPkg').value = $('#qPkg').value; renderQuote(); };

/* ---------- gallery carousel ---------- */
let cIdx = 0, autoT = null;
const place = j => [j.city, j.date].filter(Boolean).join(' · ');
function renderGallery() {
  const n = site.jobs.length; if (cIdx >= n) cIdx = 0;
  $('#stage').innerHTML = n ? site.jobs.map((j, k) => `
    <div class="cslide" data-slide="${k}" role="button" tabindex="-1" aria-label="${esc(j.title)} — ${esc(j.pkg)}">
      <div class="thumb">${ph(j.pairs[0]?.after)}<div class="badge">${esc(j.pkg)}</div><div class="count">${j.pairs.length} before / after</div><div class="view">View before &amp; after</div></div>
      <div class="cap"><h3>${esc(j.title)}</h3><small>${esc(place(j))}</small></div>
    </div>`).join('') : '<div class="car-empty">No jobs yet.</div>';
  $$('.cslide').forEach(s => { s.onclick = () => { const k = +s.dataset.slide; if (k === cIdx) openLb(k); else { cIdx = k; layout(); restartAuto(); } }; s.onkeydown = e => { if (e.key === 'Enter') s.click(); }; });
  $('#dots').innerHTML = site.jobs.map((_, k) => `<i data-slide="${k}"></i>`).join('');
  $$('#dots i').forEach(d => d.onclick = () => { cIdx = +d.dataset.slide; layout(); restartAuto(); });
  layout(); restartAuto();
}
function layout() {
  const n = site.jobs.length, w = Math.min(520, innerWidth * .78);
  $$('.cslide').forEach(s => {
    let o = +s.dataset.slide - cIdx; if (n > 2) { if (o > n / 2) o -= n; if (o < -n / 2) o += n; }
    const a = Math.abs(o);
    s.style.transform = `translateX(${o * w * .64}px) translateZ(${-a * 180}px) rotateY(${-o * 16}deg) scale(${a ? .86 : 1})`;
    s.style.opacity = a > 2 ? 0 : a === 2 ? .3 : a === 1 ? .65 : 1;
    s.style.filter = a ? 'brightness(.5)' : 'none';
    s.style.zIndex = 10 - a; s.style.pointerEvents = a > 1 ? 'none' : 'auto';
    s.tabIndex = a === 0 ? 0 : -1; s.classList.toggle('active', a === 0);
  });
  $$('#dots i').forEach((d, k) => d.classList.toggle('on', k === cIdx));
}
const cStep = d => { const n = site.jobs.length; if (!n) return; cIdx = (cIdx + d + n) % n; layout(); };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function restartAuto() { clearInterval(autoT); if (reduceMotion) return; autoT = setInterval(() => { if (!document.hidden && !$('#lb').classList.contains('open')) cStep(1); }, 4500); }
$('#cPrev').onclick = () => { cStep(-1); restartAuto(); }; $('#cNext').onclick = () => { cStep(1); restartAuto(); };
$('#stage').onmouseenter = () => clearInterval(autoT); $('#stage').onmouseleave = restartAuto;
let tx = null; $('#stage').addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
$('#stage').addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) { cStep(dx < 0 ? 1 : -1); restartAuto(); } tx = null; });
addEventListener('resize', () => { layout(); movePill(); });

/* lightbox: before/after of the same spot, side by side */
let lbJob = null, lbIdx = 0, lbReturn = null;
function openLb(i) { lbReturn = document.activeElement; lbJob = site.jobs[i]; lbIdx = 0; $('#lbTitle').textContent = lbJob.title; $('#lbMeta').innerHTML = `<span class="pkg-chip">${esc(lbJob.pkg)}</span>${esc(place(lbJob))}`; $('#lbNotes').textContent = lbJob.notes || ''; $('#lb').classList.add('open'); document.body.style.overflow = 'hidden'; drawLb(); $('#lbClose').focus(); }
window.openLb = openLb;
function drawLb() {
  const ps = lbJob.pairs, p = ps[lbIdx];
  $('#lbPrev').style.display = $('#lbNext').style.display = ps.length > 1 ? '' : 'none';
  if (!p) { $('#lbMain').innerHTML = '<div class="car-empty">No photos yet.</div>'; $('#lbStrip').innerHTML = ''; return; }
  $('#lbMain').innerHTML = `<div class="pair"><div class="pane">${beforePh(p.before)}<span class="ba-lbl">BEFORE</span></div><div class="pane">${ph(p.after)}<span class="ba-lbl a">AFTER</span></div></div><div class="spot-name">${esc(p.spot)}<span>${lbIdx + 1} / ${ps.length}</span></div>`;
  $('#lbStrip').innerHTML = ps.map((x, k) => `<button class="spot ${k === lbIdx ? 'on' : ''}" onclick="lbGo(${k})"><div class="mini">${beforePh(x.before)}${ph(x.after)}</div><span>${esc(x.spot)}</span></button>`).join('');
}
window.lbGo = k => { lbIdx = k; drawLb(); };
const lbStep = d => { const n = lbJob.pairs.length; if (!n) return; lbIdx = (lbIdx + d + n) % n; drawLb(); };
$('#lbPrev').onclick = () => lbStep(-1); $('#lbNext').onclick = () => lbStep(1);
const closeLb = () => { $('#lb').classList.remove('open'); document.body.style.overflow = ''; lbReturn?.focus?.(); };
$('#lbClose').onclick = closeLb;
$('#lb').addEventListener('click', e => { if (e.target.classList.contains('lb-stage')) closeLb(); });
document.addEventListener('keydown', e => { if (!$('#lb').classList.contains('open')) return; if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') lbStep(-1); if (e.key === 'ArrowRight') lbStep(1); });

/* ---------- reviews ---------- */
function renderReviews() {
  const r = site.reviews, avg = r.length ? r.reduce((s, x) => s + +x.stars, 0) / r.length : 5;
  // no reviews yet: hide the section instead of showing a rating nobody gave
  $('#reviews').style.display = r.length ? '' : 'none';
  $$('a[href="#reviews"]').forEach(a => a.style.display = r.length ? '' : 'none');
  $('#avgRating').textContent = avg.toFixed(1); $('#avgStars').textContent = '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));
  $('#revCount').textContent = `Based on ${r.length} review${r.length === 1 ? '' : 's'}`;
  $('#revs').innerHTML = r.map(x => { const s = Math.max(1, Math.min(5, +x.stars || 5)); return `<div class="rev coat"><div class="stars">${'★'.repeat(s)}${'☆'.repeat(5 - s)}</div><p>“${esc(x.text)}”</p><div class="who"><div class="av">${esc((x.name || '?')[0])}</div><div><b>${esc(x.name)}</b><small>${esc(x.car)}</small></div></div></div>`; }).join('');
}

/* ---------- booking ---------- */
let calMonth = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), selDay = null, selTime = null;
const bookedTimes = day => booked.filter(b => b.date === day).map(b => b.time);
const freeTimes = day => (site.openDays[day] || []).filter(x => !bookedTimes(day).includes(x));
const isOpen = day => fromIso(day) > TODAY && freeTimes(day).length > 0;
function calGrid(month, cellFn) {
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  let h = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < month.getDay(); i++) h += '<div></div>';
  for (let d = 1; d <= days; d++) h += cellFn(iso(new Date(month.getFullYear(), month.getMonth(), d)), d);
  return h;
}
function renderCal() {
  $('#mLabel').textContent = calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('#mPrev').disabled = calMonth <= new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
  $('#cal').innerHTML = calGrid(calMonth, (k, d) => { const o = isOpen(k); return `<button type="button" class="day ${o ? 'open' : 'closed'} ${k === selDay ? 'sel' : ''} ${k === iso(TODAY) ? 'today' : ''}" data-d="${k}" aria-label="${prettyDate(k)}, ${o ? 'available' : 'unavailable'}">${d}</button>`; });
  $$('#cal .day').forEach(b => b.onclick = () => pickDay(b.dataset.d));
}
$('#mPrev').onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); renderCal(); };
$('#mNext').onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); renderCal(); };
const showStep = n => $$('.bk-step').forEach((s, i) => s.classList.toggle('show', i === n));
function pickDay(d) {
  selDay = d; selTime = null; renderCal(); $('#bkDate').textContent = prettyDate(d);
  const open = isOpen(d);
  $('#times').innerHTML = open ? freeTimes(d).map(t => `<button type="button" class="tslot">${esc(t)}</button>`).join('') : '<div class="no-times">No open times this day — pick a day with a red dot.</div>';
  $('#bkHint').style.display = open ? '' : 'none';
  $$('#times .tslot').forEach(b => b.onclick = () => { selTime = b.textContent; $$('#times .tslot').forEach(x => x.classList.toggle('sel', x === b)); updateBkSummary(); });
  showStep(1); updateBkSummary();
}
function updateBkSummary() {
  if (!selDay) return;
  $('#bkSum').textContent = selTime ? `${shortDate(selDay)} at ${selTime}` : 'Pick a time above';
  $('#bkEst').textContent = 'Est. ' + money(estimate($('#fPkg').value, $('#fSize').value));
  $('#bkGo').disabled = !selTime || !isOpen(selDay);
}
// The form and the price section above always show the same package and size.
$('#fPkg').onchange = () => { $('#qPkg').value = $('#fPkg').value; renderQuote(); };
$('#fSize').onchange = () => { size = $('#fSize').value; renderPricing(true); };
/* After booking, the customer texts the owner from their own phone. The number
   is the footer phone, which the owner edits with "Edit text". Nothing is shown
   while it is still the (555) placeholder, so nobody texts a fake number. */
function ownerPhone() {
  const d = digits($('#footPhone').textContent).replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 && !d.startsWith('555') ? d : '';
}
/* On a phone the customer texts us, so their number arrives with the text and the
   form doesn't ask for it. The booking gets a short code instead, which is also in
   the text, so the owner can match the two. Computers still ask for a number, and
   so do phones until the owner's real number is set (there'd be no one to text). */
const ON_PHONE = /iPhone|iPod|Android.*Mobile/.test(navigator.userAgent);
const textsUs = () => ON_PHONE && !!ownerPhone();
function setPhoneField() {
  const el = $('#bkForm [name="phone"]'), off = textsUs();
  el.disabled = off; el.style.display = off ? 'none' : '';
}
const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
const confirmText = b => `Hi, this is ${b.name}. I just requested ${shortDate(b.date)} at ${b.time} for my ${b.vehicle}: ${b.pkg}${b.size ? ` (${b.size})` : ''}${b.addons.length ? ' + ' + b.addons.join(', ') : ''}. Est. ${money(b.est)}.${b.area ? ` Location: ${b.area}.` : ''}${b.code ? ` Booking code: ${b.code}` : ''}`;
function showTextUs(b) {
  const num = ownerPhone(), msg = confirmText(b);
  $('#txtUs').hidden = !num;
  if (!num) return false;
  const sep = /iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?';
  $('#txtBtn').href = `sms:+1${num}${sep}body=${encodeURIComponent(msg)}`;
  $('#txtPrev').textContent = msg;
  $('#txtNum').textContent = `(${num.slice(0, 3)}) ${num.slice(3, 6)}-${num.slice(6)}`;
  $('#txtCopy').onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(msg); ok = true; }
    catch { // clipboard blocked or unsupported: select the message and copy that
      getSelection().selectAllChildren($('#txtPrev'));
      try { ok = document.execCommand('copy'); } catch { /* it stays selected for a manual copy */ }
    }
    toast(ok ? 'Message copied' : 'Message selected. Press and hold it to copy.');
  };
  return true;
}
$('#bkForm').onsubmit = async e => {
  e.preventDefault(); if (!selDay || !selTime || !isOpen(selDay)) return;
  if (isAdminCode(nameField.value)) { nameField.value = ''; return; }
  const f = new FormData(e.target), p = site.packages[f.get('pkg')];
  const code = textsUs() ? newCode() : '';
  const bk = { code, date: selDay, time: selTime, name: f.get('name').trim(), phone: code ? `By text #${code}` : f.get('phone').trim(), vehicle: f.get('vehicle').trim(), pkg: p?.name || '', size: site.sizes.find(s => s.id === f.get('size'))?.label || '', area: f.get('area').trim(), addons: [...picked].map(i => site.addons[i]?.name).filter(Boolean), est: estimate(f.get('pkg'), f.get('size')) };
  if (!bk.name || !bk.vehicle) return toast('Please fill in your name and vehicle.');
  if (!code && !/^1?\d{10}$/.test(digits(bk.phone))) return toast('Please enter a 10-digit phone number.');
  const btn = $('#bkGo'); btn.disabled = true; btn.textContent = 'Sending…';
  try {
    await createBooking(bk);
    $('#bkDoneMsg').innerHTML = `<b style="color:#fff">${prettyDate(bk.date)} at ${esc(bk.time)}</b><br>${showTextUs(bk) ? (code ? '<b style="color:#fff">Last step: press send on the text.</b> We won\'t have your number until you do.' : 'Last step: send us the text below so we can confirm.') : `We'll text <b style="color:#fff">${esc(bk.phone)}</b> shortly to confirm the details.`}`;
    showStep(2); if (code) $('#txtBtn').click();   // open the messages app; the button stays in case the browser blocks it
    e.target.reset(); selDay = null; selTime = null; renderPricing();
  } catch (err) {
    toast(err.message || 'Something went wrong — please try again.');
  } finally {
    btn.textContent = 'Request this time';
    await loadBooked(); renderCal(); if (selDay) pickDay(selDay);
    FF.onBookingsChanged?.();
  }
};
$('#bkAgain').onclick = () => showStep(0);

/* ---------- page chrome ---------- */
addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', scrollY > 20), { passive: true });
$('#burger').onclick = () => { const o = $('#navLinks').classList.toggle('open'); $('#burger').classList.toggle('open', o); $('#burger').setAttribute('aria-expanded', o); };
$$('#navLinks a').forEach(a => a.onclick = () => { $('#navLinks').classList.remove('open'); $('#burger').classList.remove('open'); });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 });
$$('.reveal').forEach(el => io.observe(el));
const navIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('#navLinks a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach(s => navIO.observe(s));

function renderAll() { renderText(); renderSizes(); renderPricing(); renderGallery(); renderReviews(); renderCal(); }

/* ---------- shared with admin.js ---------- */
const FF = window.FF = {
  LIVE: ONLINE, OFFLINE, RECOVERY, sb, site, DEFAULT, DEMO_KEY, P, TODAY, ALL_TIMES,
  $, $$, esc, money, iso, fromIso, prettyDate, shortDate, byTime, digits, toast, ph, beforePh, calGrid,
  demoStore, demoWrite, demoBookings, demoSaveBookings,
  get booked() { return booked; }, loadBooked, loadContent, renderAll, renderCal, picked,
  onBookingsChanged: null
};

/* ---------- owner tools: loaded only when asked for ---------- */
let adminLoading = null;
async function loadAdmin() {
  if (adminLoading) return adminLoading;
  adminLoading = (async () => {
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'admin.css'; document.head.appendChild(link);
    const m = await import('./admin.js'); await m.init(FF);
  })();
  adminLoading.catch(() => { adminLoading = null; });   // allow another try
  return adminLoading;
}
// The only way in: pick a day in "Pick a day that works", type /admin as the
// name. (A password is still required — it's checked by Supabase, not stored here.)
const nameField = $('#bkForm [name="name"]');
const isAdminCode = v => v.replace(/[\s\u200B]/g, '').replace(/[\u2044\u2215\uFF0F]/g, '/').toLowerCase() === '/admin';
nameField.addEventListener('input', () => {
  if (!isAdminCode(nameField.value)) return;
  nameField.value = ''; nameField.blur();
  loadAdmin().then(() => FF.openLogin()).catch(e => { console.error(e); toast('Could not load. Check your connection and try again.'); });
});
function checkAdminEntry() { if (RECOVERY) loadAdmin(); }   // returning from a "reset password" email

/* ---------- boot ---------- */
$('#aboutImg').innerHTML = ph({ c: '#86868e' });
await Promise.all([loadContent(), loadBooked()]);
renderAll(); requestAnimationFrame(movePill); document.fonts?.ready.then(movePill);
document.body.classList.remove('loading');
checkAdminEntry();
