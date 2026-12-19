/* =========================================================
   Fresh Finishes — owner tools
   Downloaded only after "/admin" is typed as the name in the
   booking form. The X on the owner bar signs out completely.
   There is NO password in this file: login is checked by
   Supabase, and the database itself refuses changes from
   anyone who isn't listed as an owner.
   ========================================================= */
let FF, sb, site, $, $$, esc, money, iso, fromIso, prettyDate, shortDate, byTime, digits, toast, ph, beforePh, calGrid, P, TODAY, ALL_TIMES;
let started = false, isAdmin = false, dirty = false, bookings = [];
let drawerKind = null, aMonth, aDay = null;

export async function init(ff) {
  if (started) return; started = true;
  FF = ff;
  ({ sb, site, $, $$, esc, money, iso, fromIso, prettyDate, shortDate, byTime, digits, toast, ph, beforePh, calGrid, P, TODAY, ALL_TIMES } = ff);
  aMonth = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
  injectUI();
  FF.openLogin = async () => {
    if (isAdmin) return;
    if (FF.LIVE) { const { data } = await sb.auth.getSession(); if (data.session) return enterIfOwner(); }
    openLogin();
  };
  FF.onBookingsChanged = () => { if (isAdmin) refreshBookings(); };
  if (FF.LIVE && FF.RECOVERY) { const { data } = await sb.auth.getSession(); if (data.session) showNewPassword(); }
}

/* ---------- UI shell ---------- */
const X = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M18 6L6 18M6 6l12 12"/></svg>';
function injectUI() {
  document.body.insertAdjacentHTML('beforeend', `
  <div class="modal" id="login"><div class="modal-card coat" id="loginCard"></div></div>
  <div class="admin-bar" role="toolbar" aria-label="Owner tools">
    <div class="lbl">Owner</div>
    <button class="ab" id="abBookings">Bookings<span class="n" id="bkCount" hidden></span></button>
    <button class="ab" id="abAvail">Open days</button>
    <button class="ab" id="abText">Edit text</button>
    <button class="ab" id="abPrices">Prices</button>
    <button class="ab" id="abGallery">Gallery</button>
    <button class="ab" id="abReviews">Reviews</button>
    <button class="ab save" id="abSave">Publish</button>
    <button class="ab close" id="abOut" aria-label="Close owner mode" title="Close owner mode (signs you out)">${X}</button>
  </div>
  <div class="drawer" id="drawer">
    <div class="dr-head"><h3 id="drTitle"></h3><button class="x" id="drClose" aria-label="Close">${X}</button></div>
    <div class="dr-body" id="drBody"></div>
    <div class="dr-foot"><button class="btn btn-ghost" id="drReset">Reset section</button><button class="btn btn-red" id="drDone">Done</button></div>
  </div>`);
  $('#login').addEventListener('click', e => { if (e.target.id === 'login') closeLogin(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLogin(); });
  $('#abText').onclick = () => setEditing(!document.body.classList.contains('editing'));
  $('#abSave').onclick = publish;
  $('#abOut').onclick = logout;
  Object.entries(DRAWERS).forEach(([k, s]) => $(s).onclick = () => drawerKind === k ? closeDrawer() : openDrawer(k));
  $('#drClose').onclick = $('#drDone').onclick = closeDrawer;
  $('#drReset').onclick = resetSection;
  addEventListener('beforeunload', e => { if (isAdmin && dirty) { e.preventDefault(); e.returnValue = ''; } });
}
function closeLogin() { $('#login').classList.remove('open'); }

/* ---------- login ---------- */
function openLogin(msg = '') {
  const c = $('#loginCard');
  if (FF.LIVE) {
    c.innerHTML = `
      <h3>Owner login</h3><p>Sign in to edit the website.</p>
      <form id="lf">
        <input class="field" type="email" id="lEmail" placeholder="Email" autocomplete="username" required style="margin-bottom:10px">
        <input class="field" type="password" id="lPass" placeholder="Password" autocomplete="current-password" required>
        <div class="err" id="lErr">${esc(msg)}</div>
        <div style="display:flex;gap:10px;justify-content:space-between;align-items:center">
          <button type="button" class="small-link" id="lForgot">Forgot password?</button>
          <button class="btn btn-red" id="lGo">Log in</button>
        </div>
      </form>`;
    $('#lf').onsubmit = async e => {
      e.preventDefault(); $('#lGo').disabled = true; $('#lErr').textContent = '';
      const { error } = await sb.auth.signInWithPassword({ email: $('#lEmail').value.trim(), password: $('#lPass').value });
      $('#lGo').disabled = false;
      if (error) { $('#lErr').textContent = error.status === 400 ? 'Incorrect email or password.' : 'Could not reach the server. Check your connection and try again.'; return; }
      enterIfOwner();
    };
    $('#lForgot').onclick = async () => {
      const email = $('#lEmail').value.trim();
      if (!email) { $('#lErr').textContent = 'Type your email first, then tap “Forgot password?”.'; return; }
      await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      $('#lErr').textContent = 'If that email is an owner account, a reset link is on its way.';
    };
  } else if (FF.OFFLINE) {
    c.innerHTML = `<h3>Owner login</h3><p>Can't reach the server right now. Check your connection and try again.</p>
      <div style="display:flex;justify-content:flex-end"><button class="btn btn-ghost" id="lCancel">Close</button></div>`;
    $('#lCancel').onclick = closeLogin;
  } else {
    c.innerHTML = `
      <h3>Owner login</h3>
      <p><b style="color:#fff">Demo mode.</b> Supabase isn't connected yet, so changes only save in this browser. Once it's connected this becomes a secure email + password login.</p>
      <div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn btn-ghost" id="lCancel">Cancel</button><button class="btn btn-red" id="lDemo">Enter owner mode</button></div>`;
    $('#lCancel').onclick = closeLogin;
    $('#lDemo').onclick = enter;
  }
  $('#login').classList.add('open');
  setTimeout(() => c.querySelector('input,button.btn-red')?.focus(), 50);
}
function showNewPassword() {
  const c = $('#loginCard');
  c.innerHTML = `<h3>Set a new password</h3><p>Choose a new password for your owner account.</p>
    <form id="np"><input class="field" type="password" id="np1" placeholder="New password (8+ characters)" minlength="8" autocomplete="new-password" required>
    <div class="err" id="npErr"></div><div style="display:flex;justify-content:flex-end"><button class="btn btn-red">Save password</button></div></form>`;
  $('#login').classList.add('open');
  $('#np').onsubmit = async e => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: $('#np1').value });
    if (error) { $('#npErr').textContent = error.message; return; }
    toast('Password updated'); enterIfOwner();
  };
}
async function enterIfOwner() {
  const { data, error } = await sb.rpc('is_admin');
  if (error || data !== true) { await sb.auth.signOut(); openLogin('This account does not have owner access.'); return; }
  enter();
}
async function enter() {
  // Always start from what is published right now, so an old tab or a failed
  // page load can never overwrite the real content.
  const state = await FF.loadContent();
  if (state === 'error') { openLogin('Could not load your website. Nothing was changed. Try again.'); return; }
  FF.renderAll();
  isAdmin = true;
  $('#login').classList.remove('open');
  document.body.classList.add('admin');
  await refreshBookings();
  if (state === 'empty') await publish(true);   // first login: publish the starter content so bookings work
  toast('Owner mode on — tap ✕ on the bar to close');
}
async function logout() {
  if (dirty && !confirm('You have unpublished changes. Close owner mode anyway?')) return;
  dirty = false;
  if (FF.LIVE) {
    try { await sb.auth.signOut(); } catch (e) { console.error(e); }
    sessionStorage.clear();   // forget the login in this tab even if the server couldn't be reached
  }
  location.replace(location.pathname + location.search);
}

/* ---------- saving ---------- */
function markDirty() { dirty = true; $('#abSave').classList.add('dirty'); $('#abSave').textContent = 'Publish changes'; }
async function publish(silent) {
  if (document.body.classList.contains('editing')) $$('[data-k]').forEach(el => site.text[el.dataset.k] = el.innerHTML);
  const btn = $('#abSave'); btn.disabled = true;
  try {
    if (FF.LIVE) {
      const { error } = await sb.from('site_content').upsert({ id: 1, data: site, updated_at: new Date().toISOString() });
      if (error) throw error;
    } else {
      const s = FF.demoStore(); s.content = site; FF.demoWrite(s);
    }
    $('#footPhone').href = 'tel:' + digits($('#footPhone').textContent);
    dirty = false; btn.classList.remove('dirty'); btn.textContent = 'Publish';
    if (silent !== true) toast(FF.LIVE ? 'Published — live for everyone' : 'Saved (demo: this browser only)');
  } catch (e) {
    console.error(e); toast(e.message?.includes('quota') ? 'Storage full — use smaller photos' : 'Could not publish: ' + (e.message || 'error'));
  } finally { btn.disabled = false; }
}

/* ---------- bookings ---------- */
async function refreshBookings() {
  if (FF.LIVE) {
    const { data, error } = await sb.from('bookings').select('*').order('slot_date').order('created_at');
    if (error) { console.error(error); return; }
    bookings = data.map(r => ({ id: r.id, date: r.slot_date, time: r.slot_time, name: r.name, phone: r.phone, vehicle: r.vehicle, pkg: r.pkg, size: r.size, area: r.area, addons: r.addons || [], est: r.est, status: r.status }));
  } else bookings = FF.demoBookings();
  const n = bookings.filter(b => b.status === 'new').length;
  $('#bkCount').hidden = !n; $('#bkCount').textContent = n;
  if (drawerKind === 'bookings' || drawerKind === 'avail') drawDrawer();
}
async function setBookingStatus(id, status) {
  if (FF.LIVE) { const { error } = await sb.from('bookings').update({ status }).eq('id', id); if (error) return toast(error.message); }
  else FF.demoSaveBookings(FF.demoBookings().map(b => b.id === id ? { ...b, status } : b));
  await refreshBookings();
}
async function cancelBooking(id) {
  if (!confirm('Cancel this booking and reopen the time slot?')) return;
  if (FF.LIVE) { const { error } = await sb.from('bookings').delete().eq('id', id); if (error) return toast(error.message); }
  else FF.demoSaveBookings(FF.demoBookings().filter(b => b.id !== id));
  await refreshBookings(); await FF.loadBooked(); FF.renderCal();
}
const followUpText = b => `Hi ${String(b.name).split(' ')[0]}, this is Fresh Finishes Detailing! Confirming your ${b.pkg} on ${shortDate(b.date)} at ${b.time} for your ${b.vehicle}. Estimated total ${money(b.est)}. Reply YES to confirm, or let me know if anything changes.`;
const smsHref = (num, body) => `sms:${digits(num)}${/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(body)}`;
const bookedTimes = day => bookings.filter(b => b.date === day).map(b => b.time);

/* ---------- edit text in place ---------- */
function setEditing(on) {
  document.body.classList.toggle('editing', on); $('#abText').classList.toggle('on', on);
  $$('[data-k]').forEach(el => {
    el.contentEditable = on;
    el.oninput = on ? () => { site.text[el.dataset.k] = el.innerHTML; markDirty(); } : null;
    el.onpaste = on ? e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); } : null;
    // a question is also a button: without this the space bar toggles it instead of typing
    if (el.tagName === 'SUMMARY') el.onkeydown = on ? e => { if (e.key === ' ') { e.preventDefault(); document.execCommand('insertText', false, ' '); } } : null;
  });
  $$('#faq details').forEach(d => { d.open = on; });   // so the answers can be edited too
  if (on) toast('Click any outlined text to edit it');
}
document.addEventListener('click', e => { if (document.body.classList.contains('editing') && e.target.closest('[data-k]') && (e.target.closest('a') || e.target.closest('summary'))) e.preventDefault(); }, true);

/* ---------- drawers ---------- */
const DRAWERS = { bookings: '#abBookings', avail: '#abAvail', prices: '#abPrices', gallery: '#abGallery', reviews: '#abReviews' };
function openDrawer(kind) { drawerKind = kind; if (kind === 'bookings' || kind === 'avail') refreshBookings(); $('#drawer').classList.add('open'); Object.values(DRAWERS).forEach(s => $(s).classList.remove('on')); $(DRAWERS[kind]).classList.add('on'); $('#drReset').style.display = kind === 'bookings' ? 'none' : ''; drawDrawer(); }
function closeDrawer() { $('#drawer').classList.remove('open'); Object.values(DRAWERS).forEach(s => $(s).classList.remove('on')); drawerKind = null; if (dirty) toast('Tap “Publish changes” to make it live'); }
function resetSection() {
  if (!confirm('Reset this section to the original starter content?')) return;
  const d = structuredClone(FF.DEFAULT);
  if (drawerKind === 'prices') { site.packages = d.packages; site.addons = d.addons; }
  if (drawerKind === 'gallery') site.jobs = d.jobs;
  if (drawerKind === 'reviews') site.reviews = d.reviews;
  if (drawerKind === 'avail') { site.openDays = d.openDays; site.defaultTimes = d.defaultTimes; }
  FF.picked.clear(); changed(); drawDrawer();
}
function changed() { markDirty(); FF.renderAll(); }
const inp = (path, val, type = 'text') => `<input type="${type}" value="${esc(val)}" data-p="${path}">`;

function drawDrawer() {
  const b = $('#drBody');
  if (drawerKind === 'bookings') {
    $('#drTitle').textContent = 'Booking requests';
    const list = [...bookings].sort((a, c) => (a.status === 'done') - (c.status === 'done') || a.date.localeCompare(c.date) || byTime(a.time, c.time));
    b.innerHTML = `<p class="ed-help">Customers are asked to text you after booking, but some may skip it, so check here too. Tap <b>Text customer</b> to send a follow-up from your own phone. People who book on a phone don't enter a number: match their text to the booking by its code. No text means they haven't pressed send.</p>` +
      (list.length ? list.map(k => { const code = String(k.phone).match(/^By text #(\w+)$/)?.[1]; return `
      <div class="ed-card booking ${k.status === 'done' ? 'done' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:10px"><div><h4>${esc(k.name)}</h4><div class="when">${shortDate(k.date)} · ${esc(k.time)}</div></div>${k.status === 'new' ? '<span class="new">NEW</span>' : ''}</div>
        <dl><dt>Phone</dt><dd>${code ? `Not given. Look for a text with code <b>${code}</b>` : esc(k.phone)}</dd><dt>Vehicle</dt><dd>${esc(k.vehicle)}</dd><dt>Service</dt><dd>${esc(k.pkg)} (${esc(k.size)})${k.addons?.length ? ' + ' + esc(k.addons.join(', ')) : ''}</dd><dt>Estimate</dt><dd>${money(k.est || 0)}</dd>${k.area ? `<dt>Location</dt><dd>${esc(k.area)}</dd>` : ''}</dl>
        <div class="acts">
          ${code ? (k.status === 'new' ? `<button class="btn btn-red" data-act="contacted" data-id="${k.id}">Got their text</button>` : '') : `<a class="btn btn-red" href="${esc(smsHref(k.phone, followUpText(k)))}" data-act="contacted" data-id="${k.id}">Text customer</a>
          <a class="btn btn-ghost" href="tel:${digits(k.phone)}">Call</a>`}
          <button class="btn btn-ghost" data-act="${k.status === 'done' ? 'contacted' : 'done'}" data-id="${k.id}">${k.status === 'done' ? 'Reopen' : 'Mark done'}</button>
          <button class="del" data-act="cancel" data-id="${k.id}">Cancel &amp; free slot</button>
        </div>
      </div>`; }).join('') : '<div class="bk-empty">No booking requests yet.</div>');
    b.querySelectorAll('[data-act]').forEach(el => el.addEventListener('click', ev => {
      const id = isNaN(+el.dataset.id) ? el.dataset.id : +el.dataset.id, act = el.dataset.act;
      if (act === 'cancel') return cancelBooking(id);
      if (el.tagName === 'BUTTON') ev.preventDefault();
      setBookingStatus(id, act);
    }));
  }
  if (drawerKind === 'avail') {
    $('#drTitle').textContent = 'Open days & times';
    b.innerHTML = `
      <p class="ed-help">Tap a closed day to open it. Tap an open (red) day to choose its times or close it. Then tap <b>Publish changes</b>.</p>
      <div class="ed-card">
        <div class="cal-head"><button id="aPrev" aria-label="Previous month">‹</button><h3>${aMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3><button id="aNext" aria-label="Next month">›</button></div>
        <div class="cal acal" id="acal"></div>
        <div class="quick"><button class="del" id="qWeekdays">Open all Mon–Sat this month</button><button class="del" id="qClear">Close whole month</button></div>
      </div>
      <div class="ed-card" id="aDayCard"></div>
      <div class="ed-card"><label>Default times for newly opened days</label><div class="tgrid" id="defT">${ALL_TIMES.map(t => `<button class="${site.defaultTimes.includes(t) ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
    $('#acal').innerHTML = calGrid(aMonth, (k, d) => {
      const past = fromIso(k) <= TODAY, nb = bookedTimes(k).length;
      return `<button class="day ${site.openDays[k]?.length ? 'open' : ''} ${past ? 'past' : ''} ${k === aDay ? 'focus' : ''}" data-d="${k}" ${past ? 'disabled' : ''}>${d}${nb ? `<span class="bk">●${nb}</span>` : ''}</button>`;
    });
    const touch = () => { markDirty(); FF.renderCal(); drawDrawer(); };
    $$('#acal .day:not(.past)').forEach(x => x.onclick = () => { const k = x.dataset.d; if (!site.openDays[k]) { site.openDays[k] = [...site.defaultTimes]; markDirty(); } aDay = k; FF.renderCal(); drawDrawer(); });
    $('#aPrev').onclick = () => { aMonth.setMonth(aMonth.getMonth() - 1); drawDrawer(); };
    $('#aNext').onclick = () => { aMonth.setMonth(aMonth.getMonth() + 1); drawDrawer(); };
    $('#qWeekdays').onclick = () => { const days = new Date(aMonth.getFullYear(), aMonth.getMonth() + 1, 0).getDate(); for (let d = 1; d <= days; d++) { const dt = new Date(aMonth.getFullYear(), aMonth.getMonth(), d); if (dt > TODAY && dt.getDay() !== 0 && !site.openDays[iso(dt)]) site.openDays[iso(dt)] = [...site.defaultTimes]; } touch(); };
    $('#qClear').onclick = () => { Object.keys(site.openDays).forEach(k => { const d = fromIso(k); if (d.getMonth() === aMonth.getMonth() && d.getFullYear() === aMonth.getFullYear() && !bookedTimes(k).length) delete site.openDays[k]; }); touch(); };
    $$('#defT button').forEach(x => x.onclick = () => { const t = x.textContent, a = site.defaultTimes; a.includes(t) ? a.splice(a.indexOf(t), 1) : a.push(t); a.sort(byTime); touch(); });
    const dc = $('#aDayCard');
    if (!aDay) dc.innerHTML = '<div class="ed-help" style="margin:0">Select a day above to edit its times.</div>';
    else {
      const open = site.openDays[aDay] || [], bk = bookedTimes(aDay);
      dc.innerHTML = `<div class="ed-top"><div><label>Editing</label><b>${prettyDate(aDay)}</b></div>${open.length ? `<button class="del" id="closeDay">${bk.length ? 'Close remaining times' : 'Close this day'}</button>` : ''}</div>
        <div class="tgrid">${ALL_TIMES.map(t => `<button class="${bk.includes(t) ? 'booked' : open.includes(t) ? 'on' : ''}" ${bk.includes(t) ? 'disabled title="Booked"' : ''}>${t}</button>`).join('')}</div>`;
      $$('#aDayCard .tgrid button:not(.booked)').forEach(x => x.onclick = () => { const t = x.textContent, a = site.openDays[aDay] || (site.openDays[aDay] = []); a.includes(t) ? a.splice(a.indexOf(t), 1) : a.push(t); a.sort(byTime); if (!a.length && !bk.length) delete site.openDays[aDay]; touch(); });
      const cd = $('#closeDay'); if (cd) cd.onclick = () => { if (bk.length) site.openDays[aDay] = open.filter(t => bk.includes(t)); else delete site.openDays[aDay]; touch(); };
    }
  }
  if (drawerKind === 'prices') {
    $('#drTitle').textContent = 'Prices & packages';
    b.innerHTML = `<div class="ed-section">Packages</div>` + site.packages.map((p, i) => `
      <div class="ed-card">
        <div class="ed-top"><div><label>Name</label>${inp(`packages.${i}.name`, p.name)}</div><div><label>Time</label>${inp(`packages.${i}.time`, p.time)}</div><button class="del" data-del="packages" data-i="${i}">Delete</button></div>
        <div style="margin-top:10px"><label>Short description</label>${inp(`packages.${i}.desc`, p.desc)}</div>
        <div class="row">${site.sizes.map(s => `<div><label>${esc(s.label)} $</label>${inp(`packages.${i}.prices.${s.id}`, p.prices[s.id] ?? '', 'number')}</div>`).join('')}</div>
        <div style="margin-top:10px"><label>What's included (one per line)</label><textarea data-p="packages.${i}.items" data-lines>${esc(p.items.join('\n'))}</textarea></div>
        <label class="chkline"><input type="checkbox" ${p.pop ? 'checked' : ''} data-p="packages.${i}.pop"> Mark as "Most popular"</label>
      </div>`).join('') + `<button class="add-btn" data-add="packages">+ Add package</button><div class="ed-section">Add-ons</div>` +
      site.addons.map((a, i) => `<div class="ed-card"><div class="ed-top"><div style="flex:2"><label>Add-on</label>${inp(`addons.${i}.name`, a.name)}</div><div><label>Price $</label>${inp(`addons.${i}.price`, a.price, 'number')}</div><button class="del" data-del="addons" data-i="${i}" aria-label="Delete">✕</button></div></div>`).join('') +
      `<button class="add-btn" data-add="addons">+ Add add-on</button>`;
  }
  if (drawerKind === 'gallery') {
    $('#drTitle').textContent = 'Gallery';
    const slot = (i, pi, side, p) => `<label class="slot ${side === 'after' ? 'a' : ''}">${side === 'before' ? beforePh(p) : ph(p)}<span class="cov">${side.toUpperCase()}</span><em>${p?.src ? 'Replace' : 'Upload'}</em><input type="file" accept="image/*" hidden data-up="${i},${pi},${side}"></label>`;
    b.innerHTML = `<p class="ed-help">The package you pick is shown as a label on the photo. For each spot, upload a before and after of the <b>same spot</b> — they're shown side by side.</p>
      <button class="add-btn" data-add="jobs">+ Add new job</button>` +
      site.jobs.map((j, i) => `
      <div class="ed-card">
        <div class="ed-top"><div style="flex:2"><label>Vehicle</label>${inp(`jobs.${i}.title`, j.title)}</div><button class="del" data-move="${i},-1" aria-label="Move up">↑</button><button class="del" data-move="${i},1" aria-label="Move down">↓</button><button class="del" data-del="jobs" data-i="${i}">Delete</button></div>
        <div class="row">
          <div><label>Package (label)</label><select data-p="jobs.${i}.pkg">${[...new Set([...site.packages.map(p => p.name), j.pkg])].filter(Boolean).map(n => `<option ${n === j.pkg ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
          <div><label>City</label>${inp(`jobs.${i}.city`, j.city)}</div>
          <div><label>Date</label>${inp(`jobs.${i}.date`, j.date)}</div>
        </div>
        <div style="margin-top:10px"><label>Notes</label>${inp(`jobs.${i}.notes`, j.notes)}</div>
        ${j.pairs.map((x, pi) => `<div class="pair-ed"><div><label>Spot</label>${inp(`jobs.${i}.pairs.${pi}.spot`, x.spot)}</div>${slot(i, pi, 'before', x.before)}${slot(i, pi, 'after', x.after)}<button class="del" data-delpair="${i},${pi}" aria-label="Remove spot">✕</button></div>`).join('')}
        <button class="add-btn" style="margin:12px 0 0;padding:10px" data-addpair="${i}">+ Add before/after spot</button>
      </div>`).join('');
  }
  if (drawerKind === 'reviews') {
    $('#drTitle').textContent = 'Reviews';
    b.innerHTML = site.reviews.map((r, i) => `<div class="ed-card">
      <div class="ed-top"><div><label>Name</label>${inp(`reviews.${i}.name`, r.name)}</div><div><label>Car</label>${inp(`reviews.${i}.car`, r.car)}</div><div style="flex:.5"><label>Stars</label>${inp(`reviews.${i}.stars`, r.stars, 'number')}</div><button class="del" data-del="reviews" data-i="${i}" aria-label="Delete">✕</button></div>
      <div style="margin-top:10px"><label>Review</label><textarea data-p="reviews.${i}.text">${esc(r.text)}</textarea></div></div>`).join('') + `<button class="add-btn" data-add="reviews">+ Add review</button>`;
  }
  wire(b);
}

/* wire up inputs/buttons inside the drawer (no inline handlers) */
function wire(b) {
  b.querySelectorAll('[data-p]').forEach(el => el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', () => {
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.hasAttribute('data-lines')) v = v.split('\n').map(s => s.trim()).filter(Boolean);
    if (el.type === 'number') v = +v;
    if (el.dataset.p.endsWith('.stars')) v = Math.max(1, Math.min(5, Math.round(v) || 5));
    // renaming a package also renames its label on gallery photos
    const pk = el.dataset.p.match(/^packages\.(\d+)\.name$/);
    if (pk) { const old = site.packages[pk[1]].name; if (old && v) site.jobs.forEach(j => { if (j.pkg === old) j.pkg = v; }); if (!v) return; }
    setPath(el.dataset.p, v); changed();
    if (el.type === 'checkbox') drawDrawer();
  }));
  b.querySelectorAll('[data-del]').forEach(el => el.onclick = () => { if (!confirm('Delete this?')) return; site[el.dataset.del].splice(+el.dataset.i, 1); FF.picked.clear(); changed(); drawDrawer(); });
  b.querySelectorAll('[data-add]').forEach(el => el.onclick = () => addItem(el.dataset.add));
  b.querySelectorAll('[data-move]').forEach(el => el.onclick = () => { const [i, d] = el.dataset.move.split(',').map(Number), j = i + d; if (j < 0 || j >= site.jobs.length) return; [site.jobs[i], site.jobs[j]] = [site.jobs[j], site.jobs[i]]; changed(); drawDrawer(); });
  b.querySelectorAll('[data-addpair]').forEach(el => el.onclick = () => { site.jobs[+el.dataset.addpair].pairs.push(...P('#e10600', 'New spot')); changed(); drawDrawer(); });
  b.querySelectorAll('[data-delpair]').forEach(el => el.onclick = () => { if (!confirm('Remove this before/after?')) return; const [i, pi] = el.dataset.delpair.split(',').map(Number); site.jobs[i].pairs.splice(pi, 1); changed(); drawDrawer(); });
  b.querySelectorAll('[data-up]').forEach(el => el.onchange = () => { const [i, pi, side] = el.dataset.up.split(','); upload(+i, +pi, side, el.files); });
}
function setPath(p, v) { const k = p.split('.'); let o = site; k.slice(0, -1).forEach(x => o = o[x]); o[k.at(-1)] = v; }
function addItem(arr) {
  const n = {
    packages: { name: 'New Package', desc: 'Describe it', time: '2 hrs', prices: Object.fromEntries(site.sizes.map(s => [s.id, 100])), pop: false, items: ['Item one'] },
    addons: { name: 'New add-on', price: 25 },
    jobs: { title: 'New vehicle', pkg: site.packages[0]?.name || '', date: new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' }), city: '', notes: '', pairs: P('#e10600', 'Exterior') },
    reviews: { name: 'Customer', car: '', stars: 5, text: 'Great job!' }
  }[arr];
  arr === 'jobs' ? site.jobs.unshift(n) : site[arr].push(n); changed(); drawDrawer();
}

/* ---------- photos ---------- */
async function upload(i, pi, side, files) {
  const f = files?.[0]; if (!f) return;
  const pair = site.jobs[i].pairs[pi];   // remembered in case jobs are reordered during the upload
  toast('Uploading photo…');
  try {
    const blob = await shrink(f);
    let src;
    if (FF.LIVE) {
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await sb.storage.from('gallery').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      src = sb.storage.from('gallery').getPublicUrl(path).data.publicUrl;
    } else src = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
    pair[side] = { src };
    changed(); drawDrawer(); toast(`${side === 'before' ? 'Before' : 'After'} photo added — tap Publish changes`);
  } catch (e) { console.error(e); toast('Upload failed: ' + (e.message || 'error')); }
}
function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { const m = 1600, s = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error('Could not read image')), 'image/jpeg', .84); };
    img.onerror = () => rej(new Error('Could not read image'));
    img.src = URL.createObjectURL(file);
  });
}
