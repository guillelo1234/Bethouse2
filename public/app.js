const app = $('#app'); let me, tab = 'slots', MUTE = false, AC;
let lastSnd = 0;
function snd(f, d) { if (MUTE) return; const t = performance.now(); if (t - lastSnd < 35) return; lastSnd = t; try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.value = .08; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (e) {} }
const q = new URLSearchParams(location.search);
// ---- velocidad (Normal / Turbo / Instant), apuesta rápida y efectos ----
const SPEEDS = { normal: 1, turbo: .3, instant: 0 };
let SPEED = 'normal'; try { SPEED = localStorage.getItem('cv_speed') || 'normal'; } catch (e) {} if (!(SPEED in SPEEDS)) SPEED = 'normal';
const sp = ms => ms * SPEEDS[SPEED];
const sleepSp = ms => SPEED === 'instant' ? Promise.resolve() : new Promise(r => setTimeout(r, sp(ms)));
const speedBar = () => `<div class="speed" role="group" aria-label="Game speed">${[['normal', '🐢', 'Normal'], ['turbo', '⚡', 'Turbo'], ['instant', '🚀', 'Instant']].map(([k, i, l]) => `<button type="button" class="${k === SPEED ? 'on' : ''}" data-sp="${k}" title="${l}"><span>${i}</span>${l}</button>`).join('')}</div>`;
function bindSpeed() { app.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { SPEED = b.dataset.sp; try { localStorage.setItem('cv_speed', SPEED); } catch (e) {} app.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); }); }
const qbRow = `<div class="qb"><button type="button" data-q="min">Min</button><button type="button" data-q="half">½</button><button type="button" data-q="dbl">2×</button><button type="button" data-q="max">Max</button></div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; const f = b.closest('form'), inp = f && f.querySelector('[name=wager]'); if (!inp) return;
  const cur = cents(inp.value) || 100, bk = (f.querySelector('[name=bucket]') || {}).value || 'cash', bal = me ? me.wallet[bk] : 0;
  let v = { min: 1, half: Math.floor(cur / 2), dbl: cur * 2, max: bal }[b.dataset.q]; v = Math.max(1, Math.min(v, Math.max(bal, 1)));
  inp.value = (v / 100).toFixed(2); inp.dispatchEvent(new Event('input', { bubbles: true })); });
function burst(n = 24) { if (SPEED === 'instant' || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const host = document.createElement('div'), cols = ['#00e701', '#ffd23f', '#3b82f6', '#ed4163', '#8b5cf6']; host.className = 'burst';
  for (let i = 0; i < n; i++) { const p = document.createElement('span'), a = Math.random() * 6.283, d = 120 + Math.random() * 220; p.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 80}px;background:${cols[i % cols.length]};animation-delay:${Math.random() * 80}ms`; host.appendChild(p); }
  document.body.appendChild(host); setTimeout(() => host.remove(), 1500); }
const flashEl = (el, win) => { if (!el) return; el.classList.remove('fw', 'fl'); void el.offsetWidth; el.classList.add(win ? 'fw' : 'fl'); };

async function boot() {
  if (q.get('verify')) { try { await api('/api/auth/verify', 'POST', { token: q.get('verify') }); toast('Email verified. You can log in now.'); } catch (e) { toast(e.message, true); } history.replaceState(null, '', '/'); }
  if (q.get('reset')) return resetView(q.get('reset'));
  try { me = await api('/api/me'); main(); } catch (e) { authView(); }
}
function authView(mode = 'login') {
  const f = {
    login: `<h2>Log in</h2><form id="f"><label>Email or username<input name="identifier" required></label><label>Password<input name="password" type="password" required></label><label><span><input style="width:auto" type="checkbox" name="remember"> Remember me</span></label><button class="go">Log in</button></form><p><a class="go alt" href="/api/auth/google">Continue with Google</a></p>`,
    register: `<h2>Create account</h2><form id="f"><label>Username<input name="username" required minlength="3" maxlength="20"></label><label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" required minlength="10"></label><label>Confirm password<input name="confirm" type="password" required></label><label><span><input style="width:auto" type="checkbox" name="terms" value="1"> I accept the terms and conditions</span></label><label><span><input style="width:auto" type="checkbox" name="privacy" value="1"> I accept the privacy policy</span></label><button class="go">Create account</button></form><p class="note">Password: 10+ characters with upper case, lower case and a number.</p>`,
    forgot: `<h2>Reset password</h2><form id="f"><label>Email<input name="email" type="email" required></label><button class="go">Send reset link</button></form>`
  }[mode];
  app.innerHTML = `<header><h1>Casa Verde</h1></header><div class="card">${f}<p class="row"><button class="alt" data-m="login">Log in</button><button class="alt" data-m="register">Register</button><button class="alt" data-m="forgot">Forgot password</button></p></div>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => authView(b.dataset.m));
  bind('#f', async d => {
    if (mode === 'login') { await api('/api/auth/login', 'POST', { ...d, remember: !!d.remember }); me = await api('/api/me'); main(); }
    else if (mode === 'register') { const r = await api('/api/auth/register', 'POST', { ...d, terms: !!d.terms, privacy: !!d.privacy }); toast(r.message); authView('login'); }
    else { const r = await api('/api/auth/forgot', 'POST', d); toast(r.message); }
  });
}
function resetView(token) {
  app.innerHTML = `<header><h1>Casa Verde</h1></header><div class="card"><h2>Choose a new password</h2><form id="f"><label>New password<input name="password" type="password" required></label><label>Confirm<input name="confirm" type="password" required></label><button class="go">Change password</button></form></div>`;
  bind('#f', async d => { await api('/api/auth/reset', 'POST', { ...d, token }); history.replaceState(null, '', '/'); toast('Password changed. Log in again.'); authView(); });
}
const ICON = { slots: '🎰', blackjack: '🃏', baccarat: '🎴', dice: '🎲', limbo: '🚀', mines: '💣', crash: '📈', plinko: '🔻', keno: '🔢', flip: '🪙', wheel: '🎡', cases: '📦', boxes: '🎁' };
async function main() {
  me = await api('/api/me').catch(() => null); if (!me) return authView();
  const tabs = { slots: 'Slots', blackjack: 'Blackjack', baccarat: 'Baccarat', dice: 'Dice', limbo: 'Limbo', mines: 'Mines', crash: 'Crash', plinko: 'Plinko', keno: 'Keno', flip: 'Flip', wheel: 'Wheel', cases: 'Cases', boxes: 'Caja de Inicio' };
  const menu = { account: ['👤', 'Account'], history: ['🧾', 'History'], fair: ['🛡️', 'Provably Fair'] };
  app.innerHTML = `<header><h1>🌿 Casa Verde</h1><div class="hright"><div class="bal"><span class="pill">Cash ${money(me.wallet.cash)}</span><span class="pill">Promo ${money(me.wallet.promo)}</span></div>
  <button class="icon" id="snd" title="Sound" aria-label="Toggle sound">${MUTE ? '🔇' : '🔊'}</button><div class="usr"><button class="ubtn" id="ubtn" aria-haspopup="true" aria-expanded="false"><span class="av">${esc((me.username || '?')[0]).toUpperCase()}</span><span class="un">${esc(me.username)}</span><span class="chev">▾</span></button>
  <div class="umenu" id="umenu" role="menu"><div class="uhead"><b>${esc(me.username)}</b><small>${esc(me.email)}</small></div>${Object.entries(menu).map(([k, [i, v]]) => `<button data-t="${k}" role="menuitem"><span>${i}</span>${v}</button>`).join('')}<button class="lo" id="out" role="menuitem"><span>🚪</span>Log out</button></div></div></div></header>
  <nav>${Object.entries(tabs).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}"><span class="ic">${ICON[k]}</span>${v}</button>`).join('')}</nav><div id="view"></div>`;
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; main(); });
  $('#snd').onclick = e => { MUTE = !MUTE; e.currentTarget.textContent = MUTE ? '🔇' : '🔊'; };
  const on = $('nav .on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('#ubtn').onclick = e => { e.stopPropagation(); const o = $('#umenu').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
  document.onclick = e => { const m = $('#umenu'); if (m && !e.target.closest('.usr')) { m.classList.remove('open'); $('#ubtn').setAttribute('aria-expanded', 'false'); } };
  $('#out').onclick = async () => { await api('/api/auth/logout', 'POST'); me = null; authView(); };
  await ({ boxes, dice, history: hist, fair, account, mines, blackjack, cases, plinko, keno }[tab] || (() => play(tab)))();
}
async function boxes() {
  const list = await api('/api/boxes'), left = list.filter(b => b.opened == null).length;
  $('#view').innerHTML = `<div class="card"><h2>CAJA DE INICIO</h2><p>Open your three free welcome boxes and discover your rewards.</p><div class="boxes">${list.map(b => {
    const r = b.reward, cls = b.opened ? ' r' + (r >= 400 ? 4 : r >= 20 ? 2 : 1) : '';
    return `<div class="bx${cls}" data-id="${b.id}"><b>Box ${b.slot}</b><div class="gift">${b.opened ? (r >= 400 ? '💎' : '🪙') : '🎁'}</div><div><b class="rw">${b.opened ? money(r) : 'Unopened'}</b></div><button class="go" ${b.opened ? 'disabled' : ''}>${b.opened ? 'Opened' : 'Open'}</button></div>`;
  }).join('')}</div><p class="note"><span id="left">${left}</span> unopened. Odds per box: $4.00 1%, $0.20 45%, $0.01 54%. Expected value $0.1354 per box. The server decides the result before the animation starts. Rewards go to your promotional balance.</p><button class="alt" id="mute">Sound: ${MUTE ? 'off' : 'on'}</button></div>`;
  $('#mute').onclick = e => { MUTE = !MUTE; e.target.textContent = 'Sound: ' + (MUTE ? 'off' : 'on'); };
  app.querySelectorAll('.bx button:not(:disabled)').forEach(btn => btn.onclick = async () => {
    const card = btn.closest('.bx'); btn.disabled = true;
    try {
      const res = await api(`/api/boxes/${card.dataset.id}/open`, 'POST'); card.classList.add('shake'); snd(220, .3);
      setTimeout(() => { card.className = 'bx r' + (res.reward >= 400 ? 4 : res.reward >= 20 ? 2 : 1);
        card.querySelector('.gift').textContent = res.reward >= 400 ? '💎' : '🪙'; card.querySelector('.rw').textContent = money(res.reward); btn.textContent = 'Opened';
        for (let i = 0; i < (res.reward >= 400 ? 28 : 12); i++) { const p = document.createElement('span'), a = Math.random() * 6.28, d = 40 + Math.random() * 60; p.className = 'pt'; p.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;background:${res.reward >= 400 ? '#ffd23f' : '#3b82f6'}`; card.appendChild(p); }
        res.reward >= 400 ? [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => snd(f, .35), k * 110)) : snd(res.reward >= 20 ? 660 : 330, .3);
        toast(`You won ${money(res.reward)}`); $('#left').textContent = Math.max(0, +$('#left').textContent - 1); refresh();
      }, 800);
    } catch (e) { toast(e.message, true); btn.disabled = false; }
  });
}
async function hist(page = 0, cat = '') {
  const rows = await api(`/api/transactions?page=${page}&category=${cat}`);
  $('#view').innerHTML = `<div class="card"><h2>Transactions</h2><label>Type<select id="cat">${['', 'starter_box', 'admin_credit', 'admin_deduction', 'game_wager', 'game_payout'].map(c => `<option value="${c}" ${c === cat ? 'selected' : ''}>${c || 'All'}</option>`).join('')}</select></label>${table([['ID', r => r.id], ['Date', r => when(r.created)], ['Type', r => esc(r.category)], ['Balance', r => r.bucket], ['Amount', r => money(r.amount)], ['Status', r => r.status], ['Note', r => esc(r.reason || r.ref || '')]], rows)}<p class="row"><button class="alt" id="pv" ${page ? '' : 'disabled'}>Previous</button><button class="alt" id="nx" ${rows.length < 20 ? 'disabled' : ''}>Next</button></p></div>`;
  $('#cat').onchange = e => hist(0, e.target.value); $('#pv').onclick = () => hist(page - 1, cat); $('#nx').onclick = () => hist(page + 1, cat);
}
async function fair() {
  const f = await api('/api/fair');
  $('#view').innerHTML = `<div class="card"><h2>Provably Fair</h2><p class="mono">Active server seed hash (SHA-256):<br>${f.server_seed_hash}</p><p>Client seed: <b>${esc(f.client_seed)}</b> | Next nonce: <b>${f.nonce}</b></p><form id="f" class="row"><input name="client_seed" placeholder="New client seed (optional)" style="flex:1"><button class="go">Rotate seeds</button></form><p class="note">Rotating reveals your current server seed so you can check every roll made with it. Changing the client seed also rotates the server seed.</p>
  <h3>Previous seeds</h3>${table([['Server seed', r => `<span class="mono">${r.server_seed}</span>`], ['Client seed', r => esc(r.client_seed)], ['Rolls', r => r.nonce]], f.previous)}
  <h3>Verify a roll</h3><form id="v"><label>Server seed<input name="s" required></label><label>Client seed<input name="c" required></label><label>Nonce<input name="n" value="0" required></label><button class="go">Verify</button></form><p class="mono" id="vo"></p></div>`;
  bind('#f', async d => { await api('/api/fair/rotate', 'POST', d); toast('Seeds rotated'); fair(); });
  bind('#v', async d => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(d.s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); const sig = hx(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${d.c}:${d.n}`)));
    const h = hx(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(d.s))); $('#vo').innerHTML = `Server seed hash: ${h}<br>HMAC-SHA256: ${sig}<br>Dice roll: ${(Math.floor(parseInt(sig.slice(0, 8), 16) / 4294967296 * 10000) / 100).toFixed(2)}`; });
}
async function account() {
  const s = await api('/api/sessions');
  $('#view').innerHTML = `<div class="card"><h2>Account</h2><p>${esc(me.username)} | ${esc(me.email)} | Wallet ${esc(me.wallet.id)}</p><h3>Active sessions</h3>${table([['Started', r => when(r.created)], ['IP', r => esc(r.ip)], ['Device', r => esc((r.ua || '').slice(0, 50))], ['', r => r.current ? 'This device' : `<button class="alt" data-s="${r.id}">End</button>`]], s)}</div>
  <div class="card"><h2>Responsible gaming</h2><form id="f"><label>Take a break for (hours)<input name="break_hours" type="number" min="1" max="8760" placeholder="e.g. 24"></label><label>Daily wager limit ($, empty to remove)<input name="wager_limit" value="${me.rg.wager_limit ? (me.rg.wager_limit / 100).toFixed(2) : ''}"></label><button class="go">Save</button></form><p class="note">${me.rg.break_until > Date.now() ? 'Break active until ' + when(me.rg.break_until) : 'No break active.'} A break cannot be shortened once set.</p></div>`;
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { await api('/api/sessions/' + b.dataset.s, 'DELETE'); account(); });
  bind('#f', async d => { await api('/api/rg', 'POST', { break_hours: d.break_hours || undefined, wager_limit: d.wager_limit }); toast('Saved'); me = await api('/api/me'); account(); });
}

const SYM = ['🍒', '🍋', '🔔', '⭐', '7'], RK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const IG = {
  slots: { f: [], note: 'Three of a kind pays; two cherries pay too.', show: r => `${r.detail.reels.map(i => SYM[i]).join('  ')}   ${r.detail.mult.toFixed(2)}×` },
  limbo: { f: [['target', 'Target multiplier', '2']], note: 'Win if the result reaches your target.', show: r => `Result ${r.detail.result.toFixed(2)}× (target ${r.detail.target}×)` },
  crash: { f: [['target', 'Auto cash out at', '2']], note: 'The server draws the crash point; you win if it passes your cash-out multiplier.', show: r => `Crashed at ${r.detail.result.toFixed(2)}× (your cash-out ${r.detail.target}×)` },
  flip: { f: [['pick', 'Pick', 'heads', ['heads', 'tails']]], note: 'Pays 1.96× at 98% RTP.', show: r => `${r.detail.outcome === 'heads' ? '👑' : '⭐'} ${r.detail.outcome}` },
  wheel: { f: [], note: '20 equal segments.', show: r => `Segment ${r.detail.segment + 1}: ${r.detail.mult.toFixed(2)}×` },
  plinko: { f: [['risk', 'Risk', 'med', ['low', 'med', 'high']]], note: '12 rows.', show: r => `${r.detail.path.map(b => b ? '↘' : '↙').join('')}  bucket ${r.detail.bucket} (${r.detail.mult.toFixed(2)}×)` },
  keno: { f: [['picks', 'Pick 1-10 numbers from 1-40, comma separated', '3,7,11,18,25']], note: '10 of 40 numbers are drawn.', show: r => `Drawn: ${r.detail.drawn.join(', ')} | Hits ${r.detail.hits} (${r.detail.mult.toFixed(2)}×)` },
  baccarat: { f: [['side', 'Bet on', 'player', ['player', 'banker', 'tie']]], note: 'Ties push player and banker bets.', show: r => `Player ${r.detail.player.map(c => RK[c]).join(' ')} = ${r.detail.pt}  |  Banker ${r.detail.banker.map(c => RK[c]).join(' ')} = ${r.detail.bt}  →  ${r.detail.outcome}` },
};
async function refresh() { const old = me && me.wallet; me = await api('/api/me'); const b = $('.bal'); if (!b) return;
  [['Cash', 'cash'], ['Promo', 'promo']].forEach(([l, k], i) => { const el = b.children[i]; el.textContent = `${l} ${money(me.wallet[k])}`; if (old && old[k] !== me.wallet[k]) { el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(me.wallet[k] > old[k] ? 'up' : 'down'); } }); }
const wagerFields = `<label>Wager ($)<input name="wager" value="1.00" required></label>${qbRow}<label>Balance<select name="bucket"><option value="cash">Cash</option><option value="promo">Promo</option></select></label>`;
function play(g) {
  const c = IG[g], fast = g === 'limbo' || g === 'crash', fld = c.f.map(([n, l, v, o]) => `<label>${l}${o ? `<select name="${n}">${o.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>` : `<input name="${n}" value="${v}">`}</label>`).join('');
  $('#view').innerHTML = `<div class="card"><div class="ghead"><h2>${ICON[g]} ${tab[0].toUpperCase() + tab.slice(1)}</h2>${fast ? speedBar() : ''}</div><div class="big" id="gout">&nbsp;</div><div id="msg" class="note" style="text-align:center"></div>${fast ? '<div class="recent" id="rec"></div><div id="atot" class="note" style="text-align:center"></div>' : ''}<form id="f">${wagerFields}${fld}${fast ? '<label>Auto rounds (1 to 100)<input name="rounds" type="number" min="1" max="100" value="1"></label>' : ''}<button class="go" id="pgo">Play</button></form><p class="note">${c.note} Runs on the server, RTP set in the admin panel (default 98%). Every round uses your seed hash, client seed and nonce.${fast ? ' Turbo and Instant skip the animation; Auto rounds plays several rounds in a row and you can press Stop.' : ''}</p></div>`;
  if (fast) bindSpeed();
  let running = false, stop = false, T = { n: 0, w: 0, p: 0 }; const recent = [];
  const count = end => new Promise(res => { if (SPEED === 'instant') return res(); const o = $('#gout'), turbo = SPEED === 'turbo'; let x = 1; const iv = setInterval(() => { x = Math.min(end, turbo ? x * 1.4 + .3 : x * 1.08 + .02); o.textContent = x.toFixed(2) + '×'; if (x >= end) { clearInterval(iv); res(); } }, turbo ? 16 : 30); });
  bind('#f', async d => {
    if (running) { stop = true; return; }
    const { rounds, ...body } = d, n = fast ? Math.min(100, Math.max(1, Math.floor(+rounds) || 1)) : 1; running = true; stop = false; T = { n: 0, w: 0, p: 0 }; const btn = $('#pgo'); if (n > 1) btn.textContent = 'Stop';
    try {
      for (let i = 0; i < n && !stop; i++) {
        const r = await api('/api/games/' + g, 'POST', body), o = $('#gout'); if (!o) return;
        if (fast) await count(r.detail.result);
        o.textContent = c.show(r); o.style.color = r.payout > 0 ? '#00e701' : '#ed4163'; o.style.fontSize = '1.2rem'; flashEl(o, r.payout > 0);
        $('#msg').textContent = `${r.payout ? 'Won ' + money(r.payout) : 'No win'} (wager ${money(r.wager)}) | nonce ${r.nonce} | seed hash ${r.server_seed_hash.slice(0, 16)}…`; snd(r.payout ? 660 : 200, .25);
        if (fast) { recent.unshift({ v: r.detail.result, w: r.payout > 0 }); recent.length = Math.min(recent.length, 14); $('#rec').innerHTML = recent.map(x => `<span class="chip ${x.w ? 'w' : 'l'}">${x.v.toFixed(2)}×</span>`).join('');
          T.n++; T.w += r.wager; T.p += r.payout; if (n > 1) $('#atot').textContent = `Round ${T.n}/${n} | Wagered ${money(T.w)} | Won ${money(T.p)} | Net ${money(T.p - T.w)}`; if (r.payout && r.payout >= r.wager * 5) burst(); }
        if (i < n - 1) await sleepSp(400);
      }
    } finally { running = false; btn && (btn.textContent = 'Play'); refresh(); }
  });
}
async function mines() {
  let g = await api('/api/games/mines/current'), end = null, busy = false, last = -1;
  const free = () => [...Array(25).keys()].filter(i => !g.open.includes(i));
  const reveal = async tile => { const r = await api('/api/games/mines/reveal', 'POST', { tile }); last = tile; if (r.done) { end = r; snd(200, .3); refresh(); } else { g = r; snd(660, .1); } return r; };
  const finishWin = () => { if (end && end.payout) { snd(784, .3); if (end.mult >= 3) burst(); } };
  const draw = () => { const v = end || g; $('#view').innerHTML = `<div class="card"><div class="ghead"><h2>💣 Mines</h2>${speedBar()}</div>${!g ? `<form id="f">${wagerFields}<label>Mines (1-24)<input name="mines" type="number" min="1" max="24" value="3"></label><label>Gems for Quick play<input name="gems" type="number" min="1" max="24" value="3"></label><div class="row"><button class="go">Start</button><button type="button" class="go alt" id="qp">⚡ Quick play</button></div></form>` :
    `<p>Multiplier <b>${v.mult.toFixed(2)}×</b> | ${v.mines} mines | ${v.open.length} gems${end ? (end.payout ? ` | Won ${money(end.payout)}` : ' | Boom') : ''}</p><div class="grid" style="grid-template-columns:repeat(5,1fr);max-width:340px;margin:auto">${Array.from({ length: 25 }, (_, i) => { const o = v.open.includes(i), m = v.minePositions && v.minePositions.includes(i);
      return `<button class="alt${i === last && !end && SPEED !== 'instant' ? ' pop' : ''}" data-i="${i}" ${end || o || busy ? 'disabled' : ''} style="aspect-ratio:1;font-size:1.4rem;padding:0;${m ? 'background:#4a1a28' : o ? 'background:#0b3d22' : ''}">${m ? '💣' : o ? '💎' : ''}</button>`; }).join('')}</div>
    <p class="row"><button class="go" id="co" ${end || busy || !g.open.length ? 'disabled' : ''}>Cash out</button>${end ? '<button class="alt" id="again">New game</button>' : `<button class="alt" id="rnd" ${busy ? 'disabled' : ''}>🎲 Random tile</button>`}</p>`}<p class="note">Mine positions are fixed on the server when you start; you only see them when the game ends. RTP 98%. Quick play starts a game, reveals the number of gems you choose at random and cashes out for you (Turbo and Instant make it faster).</p></div>`;
    bindSpeed();
    bind('#f', async d => { g = await api('/api/games/mines/start', 'POST', { wager: d.wager, bucket: d.bucket, mines: +d.mines }); end = null; last = -1; refresh(); draw(); });
    const qp = $('#qp'); qp && (qp.onclick = async () => { try {
      const d = form($('#f')), want = Math.max(1, Math.min(25 - (+d.mines || 1), Math.floor(+d.gems) || 1));
      g = await api('/api/games/mines/start', 'POST', { wager: d.wager, bucket: d.bucket, mines: +d.mines }); end = null; last = -1; busy = true; refresh(); draw();
      for (let k = 0; k < want && !end; k++) { const f = free(); await reveal(f[Math.floor(Math.random() * f.length)]); if (!end && SPEED !== 'instant') { draw(); await sleepSp(380); } }
      if (!end) { end = await api('/api/games/mines/cashout', 'POST'); refresh(); } finishWin();
    } catch (e) { toast(e.message, true); } busy = false; draw(); });
    app.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { try { await reveal(+b.dataset.i); } catch (e) { toast(e.message, true); } draw(); });
    const rn = $('#rnd'); rn && (rn.onclick = async () => { try { const f = free(); await reveal(f[Math.floor(Math.random() * f.length)]); } catch (e) { toast(e.message, true); } draw(); });
    const co = $('#co'); co && (co.onclick = async () => { end = await api('/api/games/mines/cashout', 'POST'); finishWin(); refresh(); draw(); }); const ag = $('#again'); ag && (ag.onclick = () => { g = null; end = null; last = -1; draw(); }); };
  draw();
}
async function blackjack() {
  let h = await api('/api/games/blackjack/current'); const card = c => `<span class="pill" style="display:inline-block;margin:2px;background:#fff;color:#1a2c38">${RK[c]}</span>`;
  const draw = () => { $('#view').innerHTML = `<div class="card"><h2>Blackjack</h2>${h ? `<p>Dealer ${h.dealer.map(card).join('')}${h.done ? '' : '<span class="pill" style="display:inline-block;margin:2px">?</span>'} (${h.dtotal})</p><p>You ${h.player.map(card).join('')} (${h.ptotal})</p><p class="big" style="font-size:1.3rem">${h.done ? (h.payout > h.bet ? 'You win ' + money(h.payout - h.bet) : h.payout === h.bet ? 'Push' : 'You lose ' + money(h.bet)) : ''}</p>` : ''}
    <div class="row">${!h || h.done ? '' : '<button class="go" data-a="hit">Hit</button><button class="go alt" data-a="stand">Stand</button>' + (h.player.length === 2 ? '<button class="go alt" data-a="double">Double</button>' : '')}</div>${!h || h.done ? `<form id="f">${wagerFields}<button class="go">Deal</button></form>` : ''}
    <p class="note">6 decks shuffled by the provably-fair stream, dealer stands on 17, blackjack pays 6:5, double on two cards. Split, insurance and side bets are not built yet.</p></div>`;
    bind('#f', async d => { h = await api('/api/games/blackjack/deal', 'POST', d); refresh(); draw(); });
    app.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { try { h = await api('/api/games/blackjack/' + b.dataset.a, 'POST'); if (h.done) refresh(); draw(); } catch (e) { toast(e.message, true); } }); }; draw();
}
async function cases() {
  const list = await api('/api/cases');
  $('#view').innerHTML = `<div id="res" class="big" style="font-size:1.4rem"></div>${list.map(c => `<div class="card"><h2>${esc(c.name)} case: ${money(c.price)}</h2>${table([['Item', r => `${r.e} ${esc(r.n)}`], ['Value', r => money(r.v)], ['Odds', r => (r.p * 100).toFixed(1) + '%']], c.items.slice().reverse())}<p class="row"><button class="go" data-c="${c.i}">Open for ${money(c.price)}</button></p></div>`).join('')}<p class="note">Case price = (sum of item value × odds) ÷ 0.98, so every case returns 98%. Item values are approximate retail or market prices.</p>`;
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => { try { const r = await api('/api/games/cases', 'POST', { case: +b.dataset.c, bucket: 'cash' }); $('#res').textContent = `${r.detail.emoji} ${r.detail.item} worth ${money(r.payout)}`; $('#res').style.color = r.payout >= r.wager ? '#00e701' : '#ed4163'; snd(r.payout >= r.wager ? 660 : 300, .3); refresh(); window.scrollTo(0, 0); } catch (e) { toast(e.message, true); } });
}
// ======================= DICE (barra larga, Turbo/Instant, auto rolls) =======================
const cents = v => { const n = Math.round(parseFloat(v) * 100); return Number.isFinite(n) ? n : 0; };
async function dice() {
  const gi = await api('/api/game-info'), RB = gi.dice_rtp_bp; let over = true, running = false, stop = false, T = { n: 0, w: 0, p: 0 }; const recent = [];
  $('#view').innerHTML = `<div class="card dicecard"><div class="ghead"><h2>🎲 Dice</h2>${speedBar()}</div><div class="big" id="roll">--.--</div>
  <div class="dbar"><div class="dtrack"><div class="dfill"><div class="dlose" id="dl"></div><div class="dwin" id="dw"></div></div><div class="dmark" id="dm"><span id="dmv"></span></div></div>
  <input type="range" id="tg" class="dslider" min="2" max="98" step="0.01" value="50" aria-label="Target">
  <div class="dscale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div></div>
  <div class="recent" id="rec"></div>
  <div class="grid dstats"><div class="stat">Multiplier<b id="sm"></b></div><div class="stat">Win chance<b id="sc"></b></div><div class="stat">Payout on win<b id="sp"></b></div></div>
  <div class="grid dstats"><div class="stat">Rolls<b id="tr">0</b></div><div class="stat">Wagered<b id="tw">$0.00</b></div><div class="stat">Net<b id="tnn">$0.00</b></div></div>
  <form id="f"><div class="row tog"><button type="button" class="alt on" data-o="1">⬆ Roll over</button><button type="button" class="alt" data-o="">⬇ Roll under</button></div>
  <label>Wager ($)<input name="wager" id="wg" value="0.10" required></label>${qbRow}<label>Target (2 to 98)<input name="target" id="tn" type="number" min="2" max="98" step="0.01" value="50"></label>
  <label>Auto rolls (1 to 100)<input name="rolls" type="number" min="1" max="100" value="1"></label>
  <label>Balance<select name="bucket"><option value="cash">Cash</option><option value="promo">Promo</option></select></label><button class="go" id="rollbtn">Roll</button></form>
  <p class="note">RTP is set by the server (currently ${(RB / 100).toFixed(2)}%). Each roll uses your server seed hash, client seed and a nonce. Turbo shortens the animation, Instant skips it; Auto rolls plays several rolls in a row (press Stop to end).</p><div id="res" class="note"></div></div>`;
  bindSpeed();
  const tg = $('#tg'), tn = $('#tn');
  const upd = () => {
    const t = +tg.value, o = over ? 9999 - Math.round(t * 100) : Math.round(t * 100), w = cents($('#wg').value);
    $('#sm').textContent = (RB / o).toFixed(4) + '×'; $('#sc').textContent = (o / 100).toFixed(2) + '%'; $('#sp').textContent = money(Math.floor(w * RB / o));
    const lose = $('#dl'), win = $('#dw');
    if (over) { lose.style.cssText = `left:0;width:${t}%`; win.style.cssText = `left:${t}%;width:${100 - t}%`; } else { win.style.cssText = `left:0;width:${t}%`; lose.style.cssText = `left:${t}%;width:${100 - t}%`; }
  };
  tg.oninput = () => { tn.value = tg.value; upd(); };
  tn.oninput = () => { const v = Math.min(98, Math.max(2, +tn.value || 50)); tg.value = v; upd(); };
  $('#wg').oninput = upd;
  app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { over = !!b.dataset.o; app.querySelectorAll('[data-o]').forEach(x => x.classList.toggle('on', x === b)); upd(); });
  upd();
  const spin = () => new Promise(res => { if (SPEED === 'instant') return res(); const el = $('#roll'), t0 = performance.now(), dur = sp(520); el.style.color = ''; const iv = setInterval(() => { if (performance.now() - t0 >= dur) { clearInterval(iv); res(); } else el.textContent = (Math.random() * 100).toFixed(2); }, 40); });
  const showTot = () => { $('#tr').textContent = T.n; $('#tw').textContent = money(T.w); const n = T.p - T.w; $('#tnn').textContent = money(n); $('#tnn').style.color = n >= 0 ? '#00e701' : '#ed4163'; };
  bind('#f', async d => {
    if (running) { stop = true; return; }
    const n = Math.min(100, Math.max(1, Math.floor(+d.rolls) || 1)), btn = $('#rollbtn'); running = true; stop = false; T = { n: 0, w: 0, p: 0 }; if (n > 1) btn.textContent = 'Stop';
    try {
      for (let i = 0; i < n && !stop; i++) {
        const r = await api('/api/games/dice', 'POST', { wager: d.wager, target: d.target, over, bucket: d.bucket }); if (!$('#roll')) return;
        await spin();
        const mk = $('#dm'); mk.style.transition = SPEED === 'instant' ? 'none' : SPEED === 'turbo' ? 'left .18s,opacity .1s' : ''; mk.style.left = r.roll + '%'; mk.className = 'dmark show ' + (r.win ? 'w' : 'l'); $('#dmv').textContent = r.roll.toFixed(2);
        const rl = $('#roll'); rl.textContent = r.roll.toFixed(2); rl.style.color = r.win ? '#00e701' : '#ed4163'; flashEl(rl, r.win);
        recent.unshift({ v: r.roll, w: r.win }); recent.length = Math.min(recent.length, 14); $('#rec').innerHTML = recent.map(x => `<span class="chip ${x.w ? 'w' : 'l'}">${x.v.toFixed(2)}</span>`).join('');
        $('#res').textContent = `${r.win ? 'Win ' + money(r.payout) : 'Loss'} | nonce ${r.nonce} | server seed hash ${r.server_seed_hash}`;
        T.n++; T.w += cents(d.wager); T.p += r.payout; showTot(); snd(r.win ? 660 : 200, .25); if (r.win && r.payout >= cents(d.wager) * 5) burst();
        if (i < n - 1) await sleepSp(450);
      }
    } finally { running = false; const b = $('#rollbtn'); b && (b.textContent = 'Roll'); refresh(); }
  });
}

// ======================= PLINKO (muchas bolas, Turbo/Instant) =======================
async function plinko() {
  const gi = await api('/api/game-info'); const ROWS = 12, W = 760, H = 500, DX = 44, DY = 32, CX = W / 2, TOP = 40;
  let risk = 'med', stop = false, running = false, sending = false, tot = { n: 0, req: 0, land: 0, w: 0, p: 0, best: 0 }; const balls = [], flash = {};
  $('#view').innerHTML = `<div class="card"><div class="ghead"><h2>🔻 Plinko</h2>${speedBar()}</div><canvas id="pc" width="${W}" height="${H}" class="pcanvas"></canvas>
  <div class="grid dstats"><div class="stat">Balls<b id="tb">0 / 0</b></div><div class="stat">Wagered<b id="tw">$0.00</b></div><div class="stat">Won<b id="tp">$0.00</b></div><div class="stat">Net<b id="tn2">$0.00</b></div><div class="stat">Best hit<b id="tx">-</b></div></div>
  <form id="f">${wagerFields.replace('Wager ($)', 'Wager per ball ($)')}<label>Risk<select name="risk" id="rk"><option>low</option><option selected>med</option><option>high</option></select></label>
  <label>Number of balls (1 to 100)<input name="balls" id="nb" type="number" min="1" max="100" value="10"></label>
  <div class="row quick">${[1, 5, 10, 25, 50, 100].map(n => `<button type="button" class="alt" data-n="${n}">${n}</button>`).join('')}</div>
  <p class="note" id="cost"></p><button class="go" id="drop">Drop balls</button></form>
  <p class="note">12 rows. Every ball is its own provably fair round (own nonce, own ledger entries), so you can drop up to 100 balls in one go. Turbo makes the balls fall faster and drops several at once; Instant skips the flight and settles every ball immediately. RTP set in the admin panel (default 98%).</p></div>`;
  bindSpeed();
  const cv = $('#pc'), cx = cv.getContext('2d');
  const colorOf = m => m >= 20 ? '#ed4163' : m >= 4 ? '#ff8a3d' : m >= 1.2 ? '#ffd23f' : m >= 1 ? '#a3e635' : '#3b82f6';
  const px = (i, g) => CX + (g - i / 2) * DX, py = i => TOP + i * DY;
  const pts = path => { const a = [[CX, 8]]; let g = 0; for (let i = 0; i < ROWS; i++) { a.push([px(i, g), py(i)]); g += path[i]; } a.push([px(ROWS, g), py(ROWS) + 12]); return a; };
  const mults = () => gi.plinko[risk];
  function draw(now) {
    if (!document.body.contains(cv)) return;
    requestAnimationFrame(draw);
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = '#9fb3c8'; for (let i = 0; i < ROWS; i++) for (let k = 0; k <= i; k++) { cx.beginPath(); cx.arc(px(i, k), py(i), 3.2, 0, 6.283); cx.fill(); }
    const m = mults(); m.forEach((v, g) => { const x = px(ROWS, g) - DX / 2 + 2, y = py(ROWS) + 4, f = flash[g] && now - flash[g] < 500 ? Math.min(1, 1 - (now - flash[g]) / 500) : 0;
      cx.fillStyle = colorOf(v); cx.globalAlpha = .55 + .45 * f; cx.shadowColor = colorOf(v); cx.shadowBlur = 14 * f; cx.beginPath(); cx.roundRect(x, y + 4 * f, DX - 4, 34, 6); cx.fill(); cx.shadowBlur = 0; cx.globalAlpha = 1;
      cx.fillStyle = '#04141d'; cx.font = '700 12px system-ui'; cx.textAlign = 'center'; cx.fillText(v >= 100 ? Math.round(v) : v, x + (DX - 4) / 2, y + 25 + 4 * f); });
    for (let k = balls.length - 1; k >= 0; k--) { const b = balls[k], t = Math.max(0, (now - b.t0) / b.rt), i = Math.floor(t);
      if (i >= b.pts.length - 1) { balls.splice(k, 1); land(b, now); continue; }
      const f = t - i, A = b.pts[i], B = b.pts[i + 1], x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * (f * f * .6 + f * .4) - Math.sin(Math.PI * f) * 5;
      cx.fillStyle = '#fff'; cx.shadowColor = b.c; cx.shadowBlur = 12; cx.beginPath(); cx.arc(x, y, 6, 0, 6.283); cx.fill(); cx.shadowBlur = 0; cx.fillStyle = b.c; cx.beginPath(); cx.arc(x, y, 3.6, 0, 6.283); cx.fill(); }
  }
  let lastRef = 0;
  function finish() { if (running && !sending && tot.land === tot.n) { refresh(); running = false; const d = $('#drop'); d && (d.textContent = 'Drop balls'); if (tot.n) toast(`Done: ${tot.n} ball${tot.n > 1 ? 's' : ''}, ${tot.p - tot.w >= 0 ? 'won' : 'lost'} ${money(Math.abs(tot.p - tot.w))}`); } }
  function land(b, now) {
    flash[b.r.detail.bucket] = now; tot.land++; tot.w += b.r.wager; tot.p += b.r.payout; tot.best = Math.max(tot.best, b.r.detail.mult); snd(300 + b.r.detail.mult * 30, .08); if (b.r.detail.mult >= 10) burst(16); showTot();
    if (now - lastRef > 400) { lastRef = now; refresh(); } finish();
  }
  function showTot() { if (!$('#tb')) return; $('#tb').textContent = `${tot.land} / ${tot.req}`; $('#tw').textContent = money(tot.w); $('#tp').textContent = money(tot.p); const n = tot.p - tot.w; $('#tn2').textContent = money(n); $('#tn2').style.color = n >= 0 ? '#00e701' : '#ed4163'; $('#tx').textContent = tot.best ? tot.best.toFixed(2) + '×' : '-'; }
  const spawn = r => { const c = colorOf(r.detail.mult); if (SPEED === 'instant') land({ r, c }, performance.now()); else balls.push({ r, pts: pts(r.detail.path), t0: performance.now(), rt: Math.max(30, sp(120)), c }); };
  const cost = () => { const n = Math.min(100, Math.max(1, +$('#nb').value || 1)), w = cents($('[name=wager]').value); $('#cost').textContent = `Total if all ${n} balls drop: ${money(n * w)}`; };
  app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { $('#nb').value = b.dataset.n; cost(); });
  $('#nb').oninput = cost; $('[name=wager]').oninput = cost; $('#rk').onchange = e => { risk = e.target.value; }; cost();
  bind('#f', async d => {
    if (running) { stop = true; return; }
    const n = Math.min(100, Math.max(1, Math.floor(+d.balls) || 1)); risk = d.risk; running = true; stop = false; sending = true; tot = { n: 0, req: n, land: 0, w: 0, p: 0, best: 0 }; showTot(); $('#drop').textContent = 'Stop';
    const conc = SPEED === 'instant' ? 10 : SPEED === 'turbo' ? 3 : 1; let i = 0;
    try {
      while (i < n && !stop) {
        const batch = Math.min(conc, n - i), res = await Promise.allSettled(Array.from({ length: batch }, () => api('/api/games/plinko', 'POST', { wager: d.wager, bucket: d.bucket, risk }))); i += batch; let failed = false;
        for (const x of res) { if (x.status === 'fulfilled') { tot.n++; spawn(x.value); } else if (!failed) { failed = true; toast(x.reason.message, true); } }
        if (failed) break; await sleepSp(n > 30 ? 70 : 140);
      }
    } finally { sending = false; if (stop) tot.req = tot.n; showTot(); finish(); }
  });
  requestAnimationFrame(draw);
}

// ======================= KENO (multiplicador por acierto, Turbo/Instant) =======================
async function keno() {
  const gi = await api('/api/game-info'); const sel = new Set(); let drawn = [];
  $('#view').innerHTML = `<div class="card"><div class="ghead"><h2>🔢 Keno</h2>${speedBar()}</div><div class="big" id="gout">Pick 1 to 10 numbers</div><div id="msg" class="note" style="text-align:center"></div>
  <div class="kgrid">${Array.from({ length: 40 }, (_, i) => `<button type="button" class="kn" data-k="${i + 1}">${i + 1}</button>`).join('')}</div>
  <div class="row kact"><button type="button" class="alt" id="kr">🎲 Random 5</button><button type="button" class="alt" id="kc">Clear</button><span class="pill" id="kcount">0 / 10 picked</span></div>
  <h3>Multiplier per hit</h3><div class="kpay" id="kpay"></div>
  <form id="f">${wagerFields}<button class="go" id="kgo" disabled>Play</button></form>
  <p class="note">10 of 40 numbers are drawn. The multipliers above update with every number you pick, using the live RTP (default 98%). Your wager is multiplied by the value for the number of hits you get. Turbo draws the numbers fast; Instant shows the whole draw at once.</p></div>`;
  bindSpeed();
  const wg = () => cents($('[name=wager]').value);
  function pay(hl) {
    const n = sel.size, box = $('#kpay'); $('#kcount').textContent = `${n} / 10 picked`; $('#kgo').disabled = n < 1;
    if (!n) { box.innerHTML = '<span class="note">Select a number to see what each hit pays.</span>'; return; }
    box.innerHTML = gi.keno[n].map((m, h) => `<div class="kc ${m ? '' : 'zero'} ${h === hl ? 'hit' : ''}"><span>${h} hit${h === 1 ? '' : 's'}</span><b>${m ? m.toLocaleString(undefined, { minimumFractionDigits: 2 }) + '×' : '0×'}</b><i>${m ? money(Math.floor(wg() * m)) : '-'}</i></div>`).join('');
  }
  function paint(reveal) { app.querySelectorAll('.kn').forEach(b => { const k = +b.dataset.k, s = sel.has(k), d = reveal ? reveal.includes(k) : false; b.className = 'kn' + (s ? ' sel' : '') + (d ? (s ? ' hit' : ' miss') : ''); b.textContent = d && s ? '💎' : k; }); }
  const toggle = k => { if (sel.has(k)) sel.delete(k); else if (sel.size < 10) sel.add(k); else return toast('Maximum 10 numbers', true); drawn = []; $('#gout').textContent = sel.size ? `${sel.size} number${sel.size > 1 ? 's' : ''} selected` : 'Pick 1 to 10 numbers'; $('#gout').style.color = ''; paint(); pay(); };
  app.querySelectorAll('.kn').forEach(b => b.onclick = () => toggle(+b.dataset.k));
  $('#kc').onclick = () => { sel.clear(); drawn = []; paint(); pay(); $('#gout').textContent = 'Pick 1 to 10 numbers'; };
  $('#kr').onclick = () => { sel.clear(); while (sel.size < 5) sel.add(1 + Math.floor(Math.random() * 40)); drawn = []; paint(); pay(); $('#gout').textContent = '5 numbers selected'; };
  $('[name=wager]').oninput = () => pay(); paint(); pay();
  bind('#f', async d => {
    if (!sel.size) return toast('Pick at least 1 number', true);
    const picks = [...sel].sort((a, b) => a - b).join(','), btn = $('#kgo'); btn.disabled = true;
    try {
      const r = await api('/api/games/keno', 'POST', { wager: d.wager, bucket: d.bucket, picks }); drawn = r.detail.drawn;
      if (SPEED === 'instant') paint(drawn); else { const shown = []; for (const k of drawn) { shown.push(k); paint(shown); snd(sel.has(k) ? 700 : 260, .08); await sleepSp(110); if (!$('#kgo')) return; } }
      pay(r.detail.hits); const o = $('#gout'); o.textContent = `${r.detail.hits} hit${r.detail.hits === 1 ? '' : 's'} · ${r.detail.mult.toFixed(2)}×`; o.style.color = r.payout > 0 ? '#00e701' : '#ed4163'; flashEl(o, r.payout > 0);
      $('#msg').textContent = `${r.payout ? 'Won ' + money(r.payout) : 'No win'} (wager ${money(r.wager)}) | nonce ${r.nonce} | seed hash ${r.server_seed_hash.slice(0, 16)}…`; snd(r.payout ? 660 : 200, .25); if (r.detail.mult >= 5) burst(); refresh();
    } finally { const b = $('#kgo'); b && (b.disabled = sel.size < 1); }
  });
}

boot();
