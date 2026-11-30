'use strict';
/* =====================================================================
   Present portal: screens for Students, Teachers, Mentors, the HOD and
   the Principal. Reads and writes only through DB (portal/data.js).
   ===================================================================== */
(function () {

  /* ------------------------------------------------------------------
     CREDITS: edit this block to change the closing credits.
     ------------------------------------------------------------------ */
  const CREDITS = {
    creator: 'Pradyumna Bailey',
    creatorLine: 'Designed, built and dreamt up by',
    tagline: 'Every class, accounted for.',
    blocks: [
      { role: 'Made for', names: ['Students, teachers, mentors and the people who run the college'] },
      { role: 'Built with', names: ['Plain HTML, CSS and JavaScript', 'Hosted on GitHub Pages'] },
      { role: 'Special thanks', names: ['Everyone who tested the early versions'] }
    ],
    closing: 'Thank you for being Present.'
  };

  const THR = DB.THRESHOLD;
  const SUBJ = DB.SUBJ, SUBJECTS = DB.SUBJECTS;
  const LS_SESSION = 'present.portal.session';
  const LS_THEME = 'present.portal.theme';

  /* ---------- tiny helpers ---------- */
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const h = esc; // from core.js
  function pctTxt(p, d) { return p === null || p === undefined || !isFinite(p) ? '–' : p.toFixed(d === undefined ? 1 : d) + '%'; }
  function hm(m) { const hh = Math.floor(m / 60), mm = m % 60, h12 = ((hh + 11) % 12) + 1; return h12 + ':' + (mm < 10 ? '0' : '') + mm + (hh < 12 ? ' am' : ' pm'); }
  function initials(n) { return n.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/, '').split(/\s+/).map(function (x) { return x[0]; }).slice(0, 2).join('').toUpperCase(); }
  function sc(sid) { return 'var(--sc' + (SUBJ[sid] ? SUBJ[sid].color : 0) + ')'; }
  function statusFor(pct, bud) { if (pct === null) return 'none'; if (pct < THR) return 'below'; return bud <= 2 ? 'edge' : 'ok'; }
  function statusPill(st) {
    const m = { ok: ['check', 'On track'], edge: ['alert', 'Little room'], below: ['alert', 'Below ' + THR + '%'], none: ['minus', 'No classes yet'] }[st];
    return '<span class="pill ' + st + '">' + ic(m[0]) + m[1] + '</span>';
  }
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* no-op */ } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* no-op */ } }
  function download(name, text, type) {
    const b = new Blob([text], { type: type || 'text/csv' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v === null || v === undefined ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); }

  const ICONS = {
    check: '<path d="M4 8.5l2.8 2.8L12 5.5"/>',
    alert: '<path d="M8 2.2l6 10.6H2z"/><path d="M8 6.5v3"/><path d="M8 11.4v.1"/>',
    minus: '<path d="M4 8h8"/>',
    right: '<path d="M4 8h7.5M8.4 4.7L11.7 8l-3.3 3.3"/>',
    left: '<path d="M12 8H4.5M7.6 4.7L4.3 8l3.3 3.3"/>',
    home: '<path d="M2.5 7.5L8 3l5.5 4.5V13a.8.8 0 01-.8.8H3.3a.8.8 0 01-.8-.8z"/><path d="M6.5 13.8V10h3v3.8"/>',
    cal: '<rect x="2.5" y="3.5" width="11" height="10" rx="1.6"/><path d="M2.5 6.7h11M5.5 2v2.8M10.5 2v2.8"/>',
    star: '<path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3 4.3 13.3l.8-4.1L2 6.3l4.2-.5z"/>',
    target: '<circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="3"/><circle cx="8" cy="8" r=".6"/>',
    grid: '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
    pen: '<path d="M10.5 2.8l2.7 2.7L6 12.7l-3.3.6.6-3.3z"/>',
    users: '<circle cx="6" cy="5.5" r="2.4"/><path d="M1.8 13.5c.4-2.4 2.1-3.8 4.2-3.8s3.8 1.4 4.2 3.8"/><path d="M10.5 3.3a2.3 2.3 0 010 4.4M12 9.9c1.2.5 2 1.7 2.2 3.6"/>',
    upload: '<path d="M8 10.5V3M4.8 6.2L8 3l3.2 3.2M3 13h10"/>',
    inbox: '<path d="M2.5 9.5l1.8-6h7.4l1.8 6V13a.8.8 0 01-.8.8H3.3a.8.8 0 01-.8-.8z"/><path d="M2.5 9.5h3.2l.8 1.6h3l.8-1.6h3.2"/>',
    list: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.1M2.5 8h.1M2.5 12h.1"/>',
    clock: '<circle cx="8" cy="8" r="5.8"/><path d="M8 4.8V8l2.2 1.4"/>',
    sun: '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1"/>',
    moon: '<path d="M12.8 9.6A5.2 5.2 0 016.4 3.2a5.2 5.2 0 106.4 6.4z"/>',
    out: '<path d="M6 13.5H3.5a1 1 0 01-1-1v-9a1 1 0 011-1H6M10.5 11l3-3-3-3M13.5 8H6"/>',
    ext: '<path d="M9 2.5h4.5V7M13.5 2.5L7.5 8.5M11.5 9.5v3a1 1 0 01-1 1h-7a1 1 0 01-1-1v-7a1 1 0 011-1h3"/>',
    down: '<path d="M8 2.5v7.6M4.8 7.2L8 10.4l3.2-3.2M3 13h10"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    shield: '<path d="M8 1.8l5 2v4c0 3-2.2 5.3-5 6.4-2.8-1.1-5-3.4-5-6.4v-4z"/>',
    camera: '<path d="M2.5 5.5h2.2L6 3.8h4l1.3 1.7h2.2v7.2h-11z"/><circle cx="8" cy="9" r="2.2"/>',
    spark: '<path d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4M3.4 3.4l2.2 2.2M10.4 10.4l2.2 2.2M12.6 3.4l-2.2 2.2M5.6 10.4l-2.2 2.2"/>',
    building: '<path d="M2.5 13.5h11M3.5 13.5V4l4.5-2 4.5 2v9.5M6 6.5h.1M10 6.5h.1M6 9h.1M10 9h.1M7 13.5v-2.5h2v2.5"/>',
    book: '<path d="M2.5 3.5c2-.8 3.8-.8 5.5.5 1.7-1.3 3.5-1.3 5.5-.5v9c-2-.8-3.8-.8-5.5.5-1.7-1.3-3.5-1.3-5.5-.5z"/><path d="M8 4v9"/>'
  };
  function ic(n, sz) { return '<svg class="ic" viewBox="0 0 16 16" width="' + (sz || 16) + '" height="' + (sz || 16) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
  const PLANE = '<svg class="plane" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 00-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" transform="rotate(90 12 12)"/></svg>';

  /* ---------- roles ---------- */
  const ROLES = {
    student: { name: 'Student', glyph: 'book', color: 'linear-gradient(135deg,#2240c0,#6a3fd6)', blurb: 'Your day, your bunk runway, marks and targets.',
      tabs: [['home', 'Home', 'home'], ['calendar', 'Calendar', 'cal'], ['marks', 'Marks', 'star'], ['targets', 'Targets', 'target']] },
    teacher: { name: 'Teacher', glyph: 'grid', color: 'linear-gradient(135deg,#0e8ab8,#14895c)', blurb: 'Tap-the-seat attendance and marks entry.',
      tabs: [['today', 'Classes', 'grid'], ['marks', 'Marks', 'pen'], ['history', 'History', 'list']] },
    mentor: { name: 'Mentor', glyph: 'users', color: 'linear-gradient(135deg,#c98500,#eb6834)', blurb: 'Spot mentees slipping before it is too late.',
      tabs: [['mentees', 'Mentees', 'users']] },
    hod: { name: 'HOD', glyph: 'shield', color: 'linear-gradient(135deg,#d55181,#6a3fd6)', blurb: 'Section heatmaps, students and timetables.',
      tabs: [['overview', 'Overview', 'grid'], ['students', 'Students', 'users'], ['timetable', 'Timetable', 'cal'], ['activity', 'Activity', 'list']] },
    principal: { name: 'Principal', glyph: 'building', color: 'linear-gradient(135deg,#0e1a2e,#44536a)', blurb: 'The whole college at a glance, plus approvals.',
      tabs: [['college', 'College', 'building'], ['approvals', 'Approvals', 'inbox'], ['activity', 'Activity', 'list']] }
  };
  function accountsFor(role) {
    if (role === 'student') return DB.students().filter(function (s) { return s.roll <= 6 || s.base < 0.8 && s.roll < 20; }).slice(0, 18).map(function (s) { return { id: s.usn, name: s.name, sub: s.usn + ' · Section ' + s.section }; });
    return DB.STAFF.filter(function (s) { return s.role === role; }).map(function (s) {
      let sub = s.id;
      if (s.subjects) sub = s.subjects.map(function (x) { return SUBJ[x].short; }).join(', ') + ' · all sections';
      if (s.role === 'mentor') sub = 'Section ' + s.section + ' · ' + (s.to - s.from) + ' mentees';
      if (s.role === 'hod') sub = 'Head, ' + DB.DEPT.name;
      if (s.role === 'principal') sub = 'Whole college';
      return { id: s.id, name: s.name, sub: sub };
    });
  }

  /* ---------- session + routing ---------- */
  let ME = null;
  try { ME = JSON.parse(lsGet(LS_SESSION) || 'null'); } catch (e) { ME = null; }
  function meObj() {
    if (!ME) return null;
    if (ME.role === 'student') return DB.student(ME.id);
    return DB.staff(ME.id);
  }
  const PASSWORD_ROLES = ['teacher', 'mentor', 'hod', 'principal'];
  const UI = { loginErr: '', pick: null, month: null, tgt: 8.5, ext: 70, mFilter: 'risk', ttSec: 'A', ttDraft: null, ttStep: 0, ttFrom: null, heatSel: null, mSec: 'A', mField: 'ia3', q: '', take: null };

  function parseRoute() {
    const p = location.hash.replace(/^#\/?/, '').split('/');
    return { role: p[0] || '', tab: p[1] || '', arg: p.slice(2).join('/') };
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

  /* ---------- shell ---------- */
  function header(R) {
    const me = meObj();
    const roleDef = ROLES[ME.role];
    const now = DB.nowMin();
    return '<div class="demo-strip">Demo with made-up sample data. Nothing here is real or leaves your browser.</div>' +
      '<header class="top"><div class="wrap top-in">' +
      '<a class="brand" href="#/' + ME.role + '" aria-label="Present home">' + logo() + '<span>Present</span></a>' +
      '<span class="pill info hide-m">' + roleDef.name + '</span><span class="sp"></span>' +
      '<button class="clock" data-act="clock" title="Demo clock: change the time of day">' + ic('clock', 14) + hm(now) + '</button>' +
      '<button class="btn icon ghost" data-act="theme" aria-label="Switch light or dark">' + ic(isDark() ? 'sun' : 'moon') + '</button>' +
      '<div class="who"><span class="avatar">' + h(initials(me.name)) + '</span><div class="who-t"><b>' + h(me.name) + '</b><span>' + h(me.usn || me.id) + '</span></div></div>' +
      '<button class="btn icon ghost" data-act="signout" aria-label="Sign out" title="Sign out">' + ic('out') + '</button>' +
      '</div><nav class="wrap tabs ' + (roleDef.tabs.length > 1 ? 'bottom-on' : '') + '" aria-label="Sections">' +
      roleDef.tabs.map(function (t) { return '<a href="#/' + ME.role + '/' + t[0] + '" class="' + (R.tab === t[0] ? 'on' : '') + '">' + ic(t[2]) + t[1] + '</a>'; }).join('') +
      (ME.role === 'student' ? '<a href="tracker.html" class="hide-m">' + ic('ext') + 'Personal tracker</a>' : '') +
      '</nav></header>';
  }
  function footer() {
    return '<footer class="wrap foot"><span>Present · ' + h(DB.DEPT.name) + ' · Semester ' + DB.DEPT.sem + ' (sample)</span>' +
      '<span class="row"><button data-act="reset">Reset demo data</button><button data-act="credits">Credits ' + ic('spark', 13) + '</button></span></footer>';
  }
  function logo() { return '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2240c0"/><stop offset="1" stop-color="#6a3fd6"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M9 16.5l4.8 4.8L23.5 11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function isDark() { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }

  function render() {
    closeSheet();
    const R = parseRoute();
    const app = $('#app');
    document.body.classList.remove('has-bottom');
    if (!ME || !meObj() || R.role !== ME.role) {
      if (ME && meObj() && R.role !== ME.role) { location.replace('#/' + ME.role); return; }
      ME = null; app.innerHTML = landing(); document.title = 'Present'; return;
    }
    const roleDef = ROLES[ME.role];
    if (!R.tab) R.tab = roleDef.tabs[0][0];
    if (roleDef.tabs.length > 1) document.body.classList.add('has-bottom');
    const view = (VIEWS[ME.role][R.tab] || VIEWS[ME.role][roleDef.tabs[0][0]])(R);
    app.innerHTML = header(R) + '<main class="wrap">' + view + '</main>' + footer();
    document.title = 'Present · ' + roleDef.name;
    after(R);
  }
  /* post-render touches (animations that need layout) */
  function after(R) {
    requestAnimationFrame(function () {
      $$('[data-ring]').forEach(function (el) { el.style.strokeDashoffset = el.dataset.ring; });
      $$('[data-plane]').forEach(function (el) { el.style.left = el.dataset.plane; });
    });
    if (ME.role === 'teacher' && R.tab === 'take') bindSeats();
  }

  /* =================================================================
     LANDING
     ================================================================= */
  function landing() {
    let ticks = '';
    for (let i = 0; i < 72; i++) {
      const a = DB.hash('t' + i) < 0.12;
      ticks += '<i class="' + (a ? 'a' : '') + '" style="animation-delay:' + (i * 0.045).toFixed(2) + 's"></i>';
    }
    const roles = Object.keys(ROLES).map(function (k) {
      const r = ROLES[k];
      return '<button class="role" data-act="pick" data-role="' + k + '"><div class="glyph" style="background:' + r.color + '">' + ic(r.glyph, 22) + '</div><span class="go">' + ic('right') + '</span><h3>' + r.name + '</h3><p>' + r.blurb + '</p></button>';
    }).join('');
    let picker = '';
    if (UI.pick && PASSWORD_ROLES.indexOf(UI.pick) >= 0) {
      const accts = DB.STAFF.filter(function (s) { return s.role === UI.pick && s.email; });
      picker = '<div class="card picker"><div class="card-h"><h2>' + ROLES[UI.pick].name + ' sign in</h2><span class="sp"></span><span class="pill info">Demo</span></div>' +
        '<div class="login-grid"><form class="login-form" data-form="staff-login" novalidate>' +
        '<label class="fld"><span>Email</span><input class="in" type="email" name="email" id="lg-email" autocomplete="username" required placeholder="name@college.edu"></label>' +
        '<label class="fld"><span>Password</span><span class="pw"><input class="in" type="password" name="password" id="lg-pass" autocomplete="current-password" required><button type="button" class="btn sm ghost" data-act="pw-toggle" aria-label="Show password">Show</button></span></label>' +
        '<p class="lg-err" id="lg-err" role="alert">' + h(UI.loginErr || '') + '</p>' +
        '<button class="btn pri" type="submit" style="width:100%;justify-content:center">Sign in ' + ic('right') + '</button></form>' +
        '<div class="demo-creds"><b class="small">Demo logins</b><p class="small faint" style="margin:2px 0 10px">Made-up accounts for trying the demo. Tap one to fill the form.</p>' +
        accts.map(function (a) { return '<button type="button" class="acct" data-act="fill-login" data-email="' + h(a.email) + '" data-pass="' + h(a.password) + '"><span class="avatar">' + h(initials(a.name)) + '</span><span><b>' + h(a.name) + '</b><span class="mono">' + h(a.email) + '</span><span class="mono">Password: ' + h(a.password) + '</span>' + (a.subjects ? '<span>Teaches ' + a.subjects.map(function (x) { return SUBJ[x].short; }).join(', ') + '</span>' : '') + '</span></button>'; }).join('') +
        '</div></div></div>';
    } else if (UI.pick) {
      const accts = accountsFor(UI.pick);
      picker = '<div class="card picker"><div class="card-h"><h2>Sign in as a ' + ROLES[UI.pick].name.toLowerCase() + '</h2><span class="sp"></span><span class="pill info">Demo accounts</span></div>' +
        '<p class="muted small" style="margin-bottom:12px">In the real app this is a sign-in with a college ID and password, or a one-time activation code from the college. For the demo, pick any account.</p>' +
        '<div class="acct-list">' + accts.map(function (a) { return '<button class="acct" data-act="login" data-id="' + h(a.id) + '"><span class="avatar">' + h(initials(a.name)) + '</span><span><b>' + h(a.name) + '</b><span>' + h(a.sub) + '</span></span></button>'; }).join('') + '</div></div>';
    }
    return '<div class="demo-strip">Demo with made-up sample data. Nothing here is real or leaves your browser.</div>' +
      '<header class="top"><div class="wrap top-in"><a class="brand" href="#/">' + logo() + '<span>Present</span></a><span class="sp"></span>' +
      '<a class="btn ghost sm" href="tracker.html">' + ic('ext', 14) + 'Personal tracker</a>' +
      '<button class="btn icon ghost" data-act="theme" aria-label="Switch light or dark">' + ic(isDark() ? 'sun' : 'moon') + '</button></div></header>' +
      '<main class="wrap land">' +
      '<section class="land-hero"><div><span class="eyebrow">' + ic('spark', 14) + 'Attendance · Marks · Targets</span>' +
      '<h1>Every class,<br><em>accounted for.</em></h1>' +
      '<p class="lede">Teachers take attendance in seconds. Students see exactly how many classes they can still miss. Mentors, the HOD and the Principal see trouble early, while there is still time to act.</p>' +
      '<div class="row wrapr" style="margin-top:22px"><button class="btn pri" data-act="pick" data-role="student">Try the student view ' + ic('right') + '</button><button class="btn" data-act="pick" data-role="teacher">Take attendance</button></div></div>' +
      '<div aria-hidden="true"><div class="tickboard">' + ticks + '</div><div class="tick-cap"><span>SECTION A · PERIOD 3</span><span>48 SEATS</span></div></div></section>' +
      '<h2 style="font-size:22px;margin-top:20px">Who are you today?</h2>' +
      '<div class="roles">' + roles + '</div>' + picker +
      '<div class="features">' +
      '<div class="feature"><b>The bunk runway</b><p>Every subject shows how many of the remaining classes you can miss and still finish at ' + THR + '%. It grows and shrinks as teachers publish attendance.</p></div>' +
      '<div class="feature"><b>Tap the seat</b><p>Everyone starts unmarked. Mark all present, tap the empty seats, publish. Students see it straight away.</p></div>' +
      '<div class="feature"><b>Heatmaps, not spreadsheets</b><p>The HOD and Principal see colour, not rows. Tap a weak spot to see who needs help.</p></div>' +
      '</div></main>' + '<footer class="wrap foot" style="margin-top:30px"><span>Present · a demo built on the college calendar for 2026-27</span><span class="row"><button data-act="credits">Credits ' + ic('spark', 13) + '</button></span></footer>';
  }

  /* =================================================================
     STUDENT
     ================================================================= */
  function studentRows(st) {
    const t = DB.tallyStudent(st);
    return SUBJECTS.map(function (s) {
      const p = t.per[s.id];
      const pct = p.held ? p.att / p.held * 100 : null;
      const bud = DB.budget(p.att, p.held, p.rem);
      return { s: s, held: p.held, att: p.att, rem: p.rem, pct: pct, bud: bud, need: needToReach(p.att, p.held, THR), skip: canSkip(p.att, p.held, THR), st: statusFor(pct, bud) };
    });
  }
  function greeting() { const m = DB.nowMin(); return m < 720 ? 'Good morning' : (m < 1020 ? 'Good afternoon' : 'Good evening'); }

  function studentHome() {
    const st = meObj(), t = DB.tallyStudent(st), rows = studentRows(st);
    const totBud = DB.budget(t.att, t.held, t.rem);
    const C = 2 * Math.PI * 70, off = C * (1 - Math.min(100, t.pct || 0) / 100);
    const thrAngle = THR / 100 * C;
    const worst = rows.filter(function (r) { return r.st === 'below'; });
    let line;
    if (worst.length) line = 'Heads up: ' + worst.map(function (r) { return r.s.short; }).join(', ') + (worst.length === 1 ? ' is' : ' are') + ' below ' + THR + '%. Your runway below shows how to fix it.';
    else if (totBud > 10) line = 'You are comfortably above ' + THR + '% in every subject. Keep it that way.';
    else line = 'You are above ' + THR + '% everywhere, but some runways are short.';
    const hero = '<section class="hero"><div class="ring" role="img" aria-label="Overall attendance ' + pctTxt(t.pct) + '">' +
      '<svg viewBox="0 0 168 168"><circle class="trk" cx="84" cy="84" r="70" fill="none" stroke-width="14"/>' +
      '<circle class="val" cx="84" cy="84" r="70" fill="none" stroke-width="14" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-ring="' + off.toFixed(1) + '"/>' +
      '<circle class="thr" cx="84" cy="84" r="70" fill="none" stroke-width="18" stroke-dasharray="2 ' + (C - 2).toFixed(1) + '" stroke-dashoffset="' + (-thrAngle).toFixed(1) + '"/></svg>' +
      '<div class="c"><b class="num">' + (t.pct === null ? '–' : t.pct.toFixed(1)) + '<small style="font-size:20px">%</small></b><span>overall · target ' + THR + '%</span></div></div>' +
      '<div style="position:relative;z-index:1"><p>' + greeting() + ',</p><h1>' + h(st.name.split(' ')[0]) + '</h1><p style="margin-top:6px;max-width:520px">' + h(line) + '</p>' +
      '<div class="chips"><span class="chip"><b>' + t.att + '</b> of ' + t.held + ' classes attended</span><span class="chip"><b>' + Math.max(0, totBud) + '</b> classes to spare this semester</span><span class="chip">' + h(st.usn) + ' · Sec ' + st.section + ' · ' + st.batch + '</span></div></div></section>';
    return '<div class="stack">' + hero + '<div class="grid g-home">' + todayCard(st) + runwayCard(rows) + '</div></div>';
  }

  function todayCard(st) {
    const d = DB.today(), info = DB.dayInfo(d), cls = DB.classesOn(st.section, d), now = DB.nowMin();
    let body = '';
    if (!cls.length) {
      let nx = addDays(d, 1), n = 0;
      while (!DB.classesOn(st.section, nx).length && n++ < 30) nx = addDays(nx, 1);
      body = '<div class="empty"><b>' + h(info.label || 'No classes') + '</b>No classes today. Next class day: ' + fmtDate(nx) + '.</div>';
    } else {
      const items = cls.map(function (c) {
        const sid = DB.subjectFor(c, st), p = c.period;
        const cls2 = now >= p.end ? 'past' : (now >= p.start ? 'now' : '');
        let right = '';
        if (sid) {
          const pr = DB.presentAt(st, d, c, sid);
          right = pr === true ? '<span class="pill ok">' + ic('check') + 'Present</span>' : pr === false ? '<span class="pill below">' + ic('x') + 'Absent</span>' : (cls2 === 'past' || cls2 === 'now' ? '<span class="pill">Awaiting teacher</span>' : '<span class="faint small">' + hm(p.start) + '</span>');
        }
        return '<div class="tl-it ' + cls2 + (sid ? '' : ' free') + '"><span class="t">P' + p.label + '</span><span class="s">' + (sid ? '<span class="dot" style="background:' + sc(sid) + '"></span>' + h(SUBJ[sid].short) + ' <small>' + (c.split ? 'Lab · ' + st.batch : '') + '</small>' : h(c.free === 'T' ? 'Tutorial (not counted)' : c.free === 'LIB' ? 'Library (not counted)' : c.free)) + '</span>' + right + '</div>' +
          (p.brk ? '<div class="tl-brk">' + h(p.brk) + '</div>' : '');
      }).join('');
      const nowTxt = now < cls[0].period.start ? 'Classes start at ' + hm(cls[0].period.start) : now >= cls[cls.length - 1].period.end ? 'Done for the day' : 'Now: ' + hm(now);
      body = '<div class="tl">' + items + '</div><p class="small faint" style="margin-top:6px">' + ic('clock', 13) + ' ' + nowTxt + '. Use the clock at the top to try other times.</p>';
    }
    return '<section class="card"><div class="card-h"><h2>Today</h2><span class="sp"></span><span class="pill">' + fmtDate(d) + '</span></div>' + body + '</section>';
  }

  function runwayCard(rows) {
    const list = rows.map(function (r) {
      const n = Math.min(r.rem, 40), scale = r.rem > 40 ? 40 / r.rem : 1;
      let red = 0, green = 0;
      if (r.bud < 0) red = n;
      else { red = r.st === 'below' ? Math.min(n, Math.ceil(r.need * scale)) : 0; green = Math.min(n - red, Math.round(r.bud * scale)); }
      let tiles = '';
      for (let i = 0; i < n; i++) {
        const c = i < red ? 'must' : (i < red + green ? 'free' : 'att');
        tiles += '<i class="' + c + '" style="animation-delay:' + (i * 18) + 'ms"></i>';
      }
      if (!n) tiles = '<span class="small faint" style="position:relative;margin:auto">No classes left</span>';
      const planeAt = n ? ((red + green) / n * 100) : 0;
      const best = (r.att + r.rem) / ((r.held + r.rem) || 1) * 100;
      const say = r.bud < 0 ? '<b>' + Math.floor(best) + '%</b><span>best possible, attend all</span>' : '<b>' + r.bud + '</b><span>can miss, of ' + r.rem + ' left</span>';
      const tip = r.s.short + ': ' + r.att + '/' + r.held + ' attended (' + pctTxt(r.pct) + '). ' + (r.st === 'below' ? 'Attend the next ' + r.need + ' in a row to get back to ' + THR + '%.' : 'You could skip the next ' + r.skip + ' and still be at ' + THR + '% right now.');
      return '<div class="rw ' + r.st + '" data-tip="' + h(tip) + '"><div class="nm"><span class="dot" style="background:' + sc(r.s.id) + '"></span><span>' + h(r.s.short) + '<small>' + pctTxt(r.pct) + '</small></span></div>' +
        '<div class="strip" aria-hidden="true">' + tiles + (n ? '<span data-plane="calc(' + planeAt.toFixed(1) + '% + 4px)" style="position:absolute;left:4px;top:0;bottom:0;width:0;transition:left 1.2s cubic-bezier(.2,.8,.2,1)">' + PLANE + '</span>' : '') + '</div>' +
        '<div class="say">' + say + '</div></div>';
    }).join('');
    return '<section class="card"><div class="card-h"><h2>Bunk runway</h2><span class="sp"></span><span class="small muted">to finish at ' + THR + '%</span></div>' +
      '<div class="legend" style="margin-bottom:12px"><span><i class="dot" style="background:var(--good)"></i>can miss</span><span><i class="dot" style="background:var(--bad)"></i>must attend first</span><span><i class="dot" style="background:var(--line-2)"></i>rest of the semester</span></div>' +
      '<div class="runways">' + list + '</div><p class="small faint" style="margin-top:10px">Each tile is one class left this semester. Tap or hover a subject for details.</p></section>';
  }

  function studentCalendar() {
    const st = meObj(), t = DB.tallyStudent(st);
    const months = [];
    for (let d = RANGE_START.slice(0, 7); d <= RANGE_END.slice(0, 7);) { months.push(d); const dt = dateOf(d + '-01'); dt.setMonth(dt.getMonth() + 1); d = keyOf(dt).slice(0, 7); }
    if (!UI.month) UI.month = DB.today().slice(0, 7);
    const mi = Math.max(0, months.indexOf(UI.month));
    const m = months[mi], first = dateOf(m + '-01'), lead = (first.getDay() + 6) % 7;
    let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (x) { return '<div class="h">' + x + '</div>'; }).join('');
    for (let i = 0; i < lead; i++) cells += '<div class="d x"></div>';
    const dt = new Date(first);
    while (keyOf(dt).slice(0, 7) === m) {
      const k = keyOf(dt), info = DB.dayInfo(k), day = t.days[k];
      let cls = '', lb = '';
      if (k < RANGE_START || k > RANGE_END) cls = 'wk';
      else if (info.kind === 'off') { cls = info.type === 'test' || info.type === 'labtest' ? 'test' : (info.type === 'noclass' ? 'wk' : 'off'); lb = info.type === 'noclass' ? '' : info.label; }
      else if (info.kind === 'event') { cls = 'event'; lb = info.label; }
      else if (info.type !== 'regular') lb = info.label;
      if (k === DB.today()) cls += ' today';
      const bar = day ? '<div class="bar"><b style="width:' + (day.att / day.held * 100) + '%"></b><s style="width:' + ((day.held - day.att) / day.held * 100) + '%"></s></div>' : '';
      const tip = fmtDate(k, true) + (lb ? ' · ' + lb : '') + (day ? ' · ' + day.att + '/' + day.held + ' attended' : '');
      cells += '<div class="d ' + cls + '" data-tip="' + h(tip) + '"><span>' + dt.getDate() + '</span><span class="lb">' + h(lb) + '</span>' + bar + '</div>';
      dt.setDate(dt.getDate() + 1);
    }
    const mName = MON[first.getMonth()] + ' ' + first.getFullYear();
    return '<div class="page-h"><div><h1>Calendar</h1><p>College days, tests and events, with your attendance on each day.</p></div></div>' +
      '<section class="card"><div class="card-h"><button class="btn icon sm" data-act="month" data-d="-1" ' + (mi === 0 ? 'disabled' : '') + ' aria-label="Previous month">' + ic('left') + '</button>' +
      '<h2 style="min-width:120px;text-align:center">' + mName + '</h2><button class="btn icon sm" data-act="month" data-d="1" ' + (mi === months.length - 1 ? 'disabled' : '') + ' aria-label="Next month">' + ic('right') + '</button><span class="sp"></span>' +
      '<div class="legend"><span><i class="dot" style="background:var(--warn-soft);outline:1px solid var(--warn)"></i>Holiday</span><span><i class="dot" style="background:color-mix(in srgb,var(--accent-2) 30%,var(--surface))"></i>Test</span><span><i class="dot" style="background:var(--good-soft);outline:1px solid var(--good)"></i>Event</span><span><i class="dot" style="background:var(--good)"></i>Attended</span><span><i class="dot" style="background:var(--bad)"></i>Missed</span></div></div>' +
      '<div class="cal">' + cells + '</div></section>';
  }

  function studentMarks() {
    const st = meObj();
    const rows = SUBJECTS.map(function (s) {
      const m = DB.marksOf(st, s.id), c = cieEstimate(m, 'same');
      const cell = function (v, max) { return v === undefined || v === null || v === '' ? '<td class="r faint">pending</td>' : '<td class="r num">' + v + '<span class="faint small">/' + max + '</span></td>'; };
      return '<tr><td><span class="row"><span class="dot" style="background:' + sc(s.id) + '"></span><b>' + h(s.short) + '</b></span><div class="small faint" style="max-width:260px;white-space:normal">' + h(s.name) + '</div></td>' +
        cell(m.ia1, 25) + cell(m.ia2, 25) + cell(m.ia3, 25) + cell(m.asg, 10) + cell(m.prj, 15) +
        '<td class="r"><b class="num">' + (c.cie === null ? '–' : c.cie.toFixed(1)) + '</b><span class="faint small">/50</span></td></tr>';
    }).join('');
    return '<div class="page-h"><div><h1>Marks</h1><p>Published by your teachers. Internal (CIE) is out of 50: average of the three tests (25) + assignment (10) + project / lab (15).</p></div></div>' +
      '<section class="card" style="padding:0"><div class="tbl-wrap" style="border:0"><table class="tbl"><thead><tr><th>Subject</th><th class="r">IA 1</th><th class="r">IA 2</th><th class="r">IA 3</th><th class="r">Assignment</th><th class="r">Project</th><th class="r">CIE so far*</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
      '<p class="small faint" style="margin-top:10px">* Pending parts are assumed at the same rate as the parts already published.</p>';
  }

  function studentTargets() {
    const st = meObj();
    const T = UI.tgt, X = UI.ext;
    const data = SUBJECTS.map(function (s) { const m = DB.marksOf(st, s.id), c = cieEstimate(m, 'same'); return { s: s, cie: c.cie === null ? 35 : c.cie }; });
    const needs = data.map(function (d) {
      const n = neededExternal(T, d.cie), shown = Math.max(35, n);
      const cls = n > 100 ? 'no' : (n > 85 ? 'hard' : '');
      const txt = n > 100 ? 'out of reach' : (n <= 35 ? '35 (pass)' : Math.ceil(n) + '');
      return '<div class="need"><span class="row" style="gap:6px;font-weight:700;font-size:13px"><span class="dot" style="background:' + sc(d.s.id) + '"></span>' + h(d.s.short) + '</span>' +
        '<div class="bar" title="Pass mark 35"><i class="' + cls + '" style="width:' + Math.min(100, shown) + '%"></i><span class="pass"></span></div><span class="v">' + txt + '</span></div>';
    }).join('');
    let sum = 0, w = 0;
    data.forEach(function (d) { sum += (d.cie + X / 2) / 10 * d.s.credits; w += d.s.credits; });
    const proj = sum / w;
    return '<div class="page-h"><div><h1>Targets</h1><p>Drag the sliders. The numbers update as you go.</p></div></div>' +
      '<div class="grid g2"><section class="card"><div class="card-h"><h2>Aim for a CGPA</h2></div>' +
      '<div class="row" style="align-items:flex-end"><span class="bigval" id="tgt-v">' + T.toFixed(1) + '</span><span class="muted" style="padding-bottom:6px">target grade point</span></div>' +
      '<input class="slider" type="range" min="5" max="10" step="0.1" value="' + T + '" data-act="tgt" aria-label="Target CGPA">' +
      '<p class="small muted" style="margin:6px 0 12px">External exam marks you need (out of 100) in each subject, given your internal marks so far:</p>' + needs +
      '<div class="legend" style="margin-top:10px"><span><i class="dot" style="background:var(--accent)"></i>within reach</span><span><i class="dot" style="background:var(--warn)"></i>above 85, tough</span><span><i class="dot" style="background:var(--bad)"></i>over 100, not possible</span><span>| marks the 35 pass line</span></div></section>' +
      '<section class="card"><div class="card-h"><h2>What if I score…</h2></div>' +
      '<div class="row" style="align-items:flex-end"><span class="bigval" id="ext-v">' + X + '</span><span class="muted" style="padding-bottom:6px">in every external exam</span></div>' +
      '<input class="slider" type="range" min="35" max="100" step="1" value="' + X + '" data-act="ext" aria-label="Expected external marks">' +
      '<div style="margin-top:18px;padding:18px;border-radius:16px;background:linear-gradient(135deg,var(--accent-soft),transparent)"><div class="small muted">Projected CGPA</div><div class="bigval" style="font-size:56px">' + proj.toFixed(2) + '</div>' +
      '<div class="small muted" style="margin-top:6px">' + (proj >= T ? 'That beats your target of ' + T.toFixed(1) + '.' : 'That is ' + (T - proj).toFixed(2) + ' short of your target of ' + T.toFixed(1) + '.') + '</div></div>' +
      '<p class="small faint" style="margin-top:12px">Grade point per subject = (internal out of 50 + external ÷ 2) ÷ 10, as in the personal tracker. Check your university\'s rules for grade boundaries.</p></section></div>';
  }

  /* =================================================================
     TEACHER
     ================================================================= */
  function teacherToday() {
    const me = meObj(), d = DB.today(), now = DB.nowMin();
    const list = DB.sessionsForTeacher(me.id, d);
    const yday = (function () { let k = addDays(d, -1), n = 0; while (!DB.sessionsForTeacher(me.id, k).length && n++ < 20) k = addDays(k, -1); return k; })();
    const done = list.filter(function (s) { return s.done; }).length;
    const item = function (s) {
      const sess = DB.getSession(s.key), isNow = s.date === d && now >= s.period.start && now < s.period.end;
      const right = sess ? '<span class="pill ok">' + ic('check') + 'Published · ' + sess.absent.length + ' absent</span>' : (s.done ? '<span class="pill">Recorded</span>' : (isNow ? '<span class="pill info">Now · take it</span>' : '<span class="pill">Not taken</span>'));
      return '<button class="sess ' + (isNow ? 'now' : '') + '" data-act="open-sess" data-key="' + h(s.key) + '"><span class="t">' + hm(s.period.start) + '<br>P' + s.period.label + '</span>' +
        '<span><b>' + h(SUBJ[s.subj].short) + ' · Section ' + s.section + (s.batch ? ' · Lab ' + s.batch : '') + '</b><div class="small faint">' + DB.roster(s).length + ' students</div></span>' + right + '</button>';
    };
    return '<div class="page-h"><div><h1>' + greeting() + ', ' + h(me.name.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/, '').split(' ')[0]) + '</h1><p>' + h(SUBJ[me.subjects[0]].name) + '</p></div></div>' +
      '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Classes today</div><div class="v">' + list.length + '</div><div class="s">' + fmtDate(d) + '</div></div>' +
      '<div class="card kpi"><div class="k">Taken</div><div class="v">' + done + ' / ' + list.length + '</div><div class="s">published to students</div></div>' +
      '<div class="card kpi span2"><div class="k">How it works</div><div class="s" style="font-size:13.5px;color:var(--ink-2)">Open a class, tap <b>Mark all present</b>, then tap the seats of anyone absent. Publish. That\'s it.</div></div></div>' +
      '<section class="card"><div class="card-h"><h2>Today</h2></div><div class="sess-list">' + (list.length ? list.map(item).join('') : '<div class="empty"><b>No classes today</b>' + h(DB.dayInfo(d).label || '') + '</div>') + '</div></section>' +
      '<section class="card" style="margin-top:16px"><div class="card-h"><h2>' + fmtDate(yday) + '</h2><span class="small muted">earlier, open to correct</span></div><div class="sess-list">' + DB.sessionsForTeacher(me.id, yday).map(item).join('') + '</div></section>';
  }

  function findSession(key) {
    const parts = key.split('|');
    const me = meObj();
    return DB.sessionsForTeacher(me.id, parts[1]).filter(function (s) { return s.key === key; })[0] || null;
  }
  function teacherTake(R) {
    const s = findSession(decodeURIComponent(R.arg));
    if (!s) return '<div class="empty"><b>Class not found</b><a href="#/teacher/today">Back to classes</a></div>';
    const roster = DB.roster(s);
    if (!UI.take || UI.take.key !== s.key) {
      const marks = {};
      const sess = DB.getSession(s.key);
      if (sess) roster.forEach(function (st) { marks[st.usn] = sess.absent.indexOf(st.usn) >= 0 ? 'a' : 'p'; });
      else if (s.date < DB.today()) {
        const c = DB.classesOn(s.section, s.date).filter(function (x) { return x.pid === s.pid; })[0];
        roster.forEach(function (st) { const p = DB.presentAt(st, s.date, c, s.subj); if (p !== null) marks[st.usn] = p ? 'p' : 'a'; });
      }
      UI.take = { key: s.key, marks: marks };
    }
    let seats = '';
    roster.forEach(function (st, i) {
      if (i % 8 === 4) seats += '<span class="aisle"></span>';
      const m = UI.take.marks[st.usn] || '';
      seats += '<button class="seat ' + m + '" data-usn="' + st.usn + '" aria-pressed="' + (m === 'a') + '" aria-label="Roll ' + st.roll + ', ' + h(st.name) + ', ' + (m === 'a' ? 'absent' : m === 'p' ? 'present' : 'not marked') + '" style="transition-delay:' + ((i % 8) * 25 + Math.floor(i / 8) * 40) + 'ms">' + st.roll + '<small>' + h(st.name.split(' ')[0]) + '</small></button>';
    });
    return '<div class="page-h"><div><a href="#/teacher/today" class="small">' + ic('left', 13) + ' All classes</a><h1>' + h(SUBJ[s.subj].short) + ' · Section ' + s.section + (s.batch ? ' · Lab ' + s.batch : '') + '</h1>' +
      '<p>' + fmtDate(s.date, true) + ' · Period ' + s.period.label + ' · ' + h(s.period.time) + '</p></div></div>' +
      '<section class="card"><div class="row wrapr" style="margin-bottom:14px"><button class="btn good" data-act="all-present">' + ic('check') + 'Mark all present</button><button class="btn ghost" data-act="clear-marks">Clear</button><span class="sp"></span><span class="small muted">Tap a seat: present → absent → present</span></div>' +
      '<div class="board">FRONT · BOARD</div><div class="seats" id="seats">' + seats + '</div>' +
      '<div id="absent-list" class="small muted" style="margin-top:14px"></div></section>' +
      '<div class="take-bar"><div class="count" id="counts"></div><span class="sp"></span><button class="btn pri" data-act="publish" data-key="' + h(s.key) + '" id="pub">Publish</button></div>';
  }
  function bindSeats() { updateCounts(); }
  function updateCounts() {
    if (!UI.take) return;
    const s = findSession(UI.take.key); if (!s) return;
    const roster = DB.roster(s);
    let p = 0, a = 0; const absentees = [];
    roster.forEach(function (st) { const m = UI.take.marks[st.usn]; if (m === 'p') p++; else if (m === 'a') { a++; absentees.push(st); } });
    const u = roster.length - p - a;
    const c = $('#counts'); if (!c) return;
    c.innerHTML = '<span style="color:var(--good-text)"><b>' + p + '</b> present</span><span style="color:var(--bad-text)"><b>' + a + '</b> absent</span>' + (u ? '<span class="faint"><b>' + u + '</b> unmarked</span>' : '');
    const pub = $('#pub'); pub.disabled = u > 0; pub.textContent = u > 0 ? 'Mark everyone to publish' : 'Publish attendance';
    $('#absent-list').innerHTML = absentees.length ? '<b>Absent:</b> ' + absentees.map(function (st) { return st.roll + ' ' + h(st.name); }).join(' · ') : '';
  }
  function setSeat(el, m) {
    UI.take.marks[el.dataset.usn] = m;
    el.className = 'seat ' + m;
    el.setAttribute('aria-pressed', String(m === 'a'));
  }

  function teacherMarks() {
    const me = meObj(), sid = me.subjects[0];
    const list = DB.sectionStudents(UI.mSec);
    const F = { ia1: ['IA test 1', 25], ia2: ['IA test 2', 25], ia3: ['IA test 3', 25], asg: ['Assignment', 10], prj: ['Project / lab', 15] };
    const f = UI.mField, max = F[f][1];
    const rows = list.map(function (st) {
      const m = DB.marksOf(st, sid), v = m[f];
      return '<tr><td class="num">' + st.roll + '</td><td>' + h(st.name) + '<div class="small faint">' + st.usn + '</div></td><td class="r"><input class="in sm num" type="number" min="0" max="' + max + '" step="0.5" data-usn="' + st.usn + '" value="' + (v === undefined ? '' : v) + '" aria-label="' + F[f][0] + ' for ' + h(st.name) + '"></td></tr>';
    }).join('');
    return '<div class="page-h"><div><h1>Marks</h1><p>' + h(SUBJ[sid].short) + ' · ' + h(SUBJ[sid].name) + '</p></div></div>' +
      '<section class="card"><div class="row wrapr" style="margin-bottom:14px"><div class="seg">' + DB.SECTIONS.map(function (x) { return '<button class="' + (UI.mSec === x ? 'on' : '') + '" data-act="msec" data-v="' + x + '">Section ' + x + '</button>'; }).join('') + '</div>' +
      '<select class="in" data-act="mfield" aria-label="Which marks">' + Object.keys(F).map(function (k) { return '<option value="' + k + '"' + (k === f ? ' selected' : '') + '>' + F[k][0] + ' (out of ' + F[k][1] + ')</option>'; }).join('') + '</select>' +
      '<span class="sp"></span><button class="btn pri" data-act="save-marks">' + ic('upload') + 'Publish ' + F[f][0] + '</button></div>' +
      '<div class="tbl-wrap"><table class="tbl" id="marks-tbl"><thead><tr><th>Roll</th><th>Student</th><th class="r">Marks /' + max + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small faint" style="margin-top:10px">Leave a box empty if the student has not taken it yet. Students see published marks immediately.</p></section>';
  }

  function teacherHistory() {
    const me = meObj(), log = DB.audit().filter(function (a) { return a.who === me.name; });
    return '<div class="page-h"><div><h1>History</h1><p>What you have published from this browser.</p></div></div>' + activityList(log);
  }

  /* =================================================================
     MENTOR
     ================================================================= */
  function spark(vals) {
    if (vals.length < 2) return '';
    const W = 90, H = 28, lo = 50, hi = 100;
    const pts = vals.map(function (v, i) { return (i / (vals.length - 1) * W).toFixed(1) + ',' + (H - (Math.max(lo, v) - lo) / (hi - lo) * H).toFixed(1); });
    const ty = (H - (THR - lo) / (hi - lo) * H).toFixed(1);
    return '<svg class="spark" viewBox="0 0 90 28" aria-hidden="true"><line x1="0" x2="90" y1="' + ty + '" y2="' + ty + '"/><path d="M' + pts.join('L') + '"/></svg>';
  }
  function mentees() {
    const me = meObj();
    return DB.sectionStudents(me.section).slice(me.from, me.to);
  }
  function mentorView() {
    const list = mentees().map(function (st) { const t = DB.tallyStudent(st); const rows = studentRows(st); return { st: st, t: t, low: rows.filter(function (r) { return r.st === 'below'; }) }; })
      .sort(function (a, b) { return (a.t.pct || 0) - (b.t.pct || 0); });
    const risk = list.filter(function (x) { return x.t.pct < THR || x.low.length; });
    const shown = UI.mFilter === 'risk' ? risk : list;
    const items = shown.map(function (x) {
      const st = statusFor(x.t.pct, x.low.length ? 0 : 5);
      const notes = DB.notes(x.st.usn).length;
      return '<button class="mentee" data-act="mentee" data-usn="' + x.st.usn + '"><span class="avatar">' + h(initials(x.st.name)) + '</span>' +
        '<span style="min-width:0"><b>' + h(x.st.name) + '</b><div class="small faint">' + x.st.usn + (x.low.length ? ' · low in ' + x.low.map(function (r) { return r.s.short; }).join(', ') : '') + (notes ? ' · ' + notes + ' note' + (notes > 1 ? 's' : '') : '') + '</div></span>' +
        '<span class="row">' + spark(x.t.weeks) + '<span class="pill ' + st + ' num">' + pctTxt(x.t.pct) + '</span></span></button>';
    }).join('');
    return '<div class="page-h"><div><h1>Your mentees</h1><p>Section ' + meObj().section + ' · weekly attendance trend, worst first. The dotted line is ' + THR + '%.</p></div></div>' +
      '<div class="grid g3" style="margin-bottom:16px"><div class="card kpi"><div class="k">Mentees</div><div class="v">' + list.length + '</div></div>' +
      '<div class="card kpi"><div class="k">Need attention</div><div class="v" style="color:var(--bad-text)">' + risk.length + '</div><div class="s">below ' + THR + '% overall or in a subject</div></div>' +
      '<div class="card kpi"><div class="k">Group average</div><div class="v">' + pctTxt(list.reduce(function (a, x) { return a + (x.t.pct || 0); }, 0) / (list.length || 1)) + '</div></div></div>' +
      '<section class="card"><div class="card-h"><div class="seg"><button class="' + (UI.mFilter === 'risk' ? 'on' : '') + '" data-act="mfilter" data-v="risk">Needs attention (' + risk.length + ')</button><button class="' + (UI.mFilter === 'all' ? 'on' : '') + '" data-act="mfilter" data-v="all">Everyone</button></div></div>' +
      '<div class="sess-list">' + (items || '<div class="empty"><b>All clear</b>Nobody needs attention right now.</div>') + '</div></section>';
  }
  function studentSheet(usn, withNotes) {
    const st = DB.student(usn), t = DB.tallyStudent(st), rows = studentRows(st);
    const notes = DB.notes(usn);
    const tbl = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th><th class="r">Attended</th><th class="r">%</th><th class="r">Can miss</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td><span class="row"><span class="dot" style="background:' + sc(r.s.id) + '"></span>' + h(r.s.short) + '</span></td><td class="r num">' + r.att + '/' + r.held + '</td><td class="r"><span class="pill ' + r.st + ' num">' + pctTxt(r.pct) + '</span></td><td class="r num">' + (r.bud < 0 ? '–' : r.bud) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return '<div class="row" style="margin-bottom:14px"><span class="avatar" style="width:44px;height:44px">' + h(initials(st.name)) + '</span><div><h2 style="font-size:20px">' + h(st.name) + '</h2><div class="small faint">' + st.usn + ' · Section ' + st.section + ' · ' + st.batch + '</div></div><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' +
      '<div class="row" style="margin-bottom:14px"><span class="bigval" style="font-size:36px">' + pctTxt(t.pct) + '</span><span class="muted small">overall · ' + t.att + ' of ' + t.held + ' classes</span></div>' + tbl +
      (withNotes ? '<h3 style="margin:20px 0 8px">Mentor notes</h3><textarea class="in" id="note-txt" rows="3" placeholder="e.g. Spoke to parents on phone, will attend extra lab"></textarea><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn pri sm" data-act="add-note" data-usn="' + usn + '">Save note</button></div>' +
        '<div style="margin-top:10px">' + (notes.length ? notes.map(function (n) { return '<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="small faint">' + new Date(n.at).toLocaleString() + ' · ' + h(n.by) + '</div>' + h(n.text) + '</div>'; }).join('') : '<p class="small faint">No notes yet.</p>') + '</div>' : '');
  }

  /* =================================================================
     HOD
     ================================================================= */
  const HEAT_BINS = [[94, 'var(--heat5)', 'var(--ht5)'], [91, 'var(--heat4)', 'var(--ht4)'], [88, 'var(--heat3)', 'var(--ht3)'], [85, 'var(--heat2)', 'var(--ht2)'], [80, 'var(--heat1)', 'var(--ht1)'], [0, 'var(--heat0)', 'var(--ht0)']];
  function heatStyle(p) { for (let i = 0; i < HEAT_BINS.length; i++) if (p >= HEAT_BINS[i][0]) return 'background:' + HEAT_BINS[i][1] + ';color:' + HEAT_BINS[i][2]; return ''; }
  function heatLegend() {
    return '<div class="heat-legend"><span>Attendance</span><span>under 80%</span><span class="sw">' + HEAT_BINS.slice().reverse().map(function (b) { return '<i style="background:' + b[1] + '"></i>'; }).join('') + '</span><span>94%+</span><span style="margin-left:10px">' + ic('alert', 13) + ' below ' + THR + '%</span></div>';
  }
  function hodOverview() {
    const all = DB.sectionSummary(null);
    const d = DB.today();
    let total = 0, taken = 0;
    DB.SECTIONS.forEach(function (sec) { DB.classesOn(sec, d).forEach(function (c) { if (c.free) return; const subs = c.split ? [c.map.K1, c.map.K2] : [c.subj]; subs.forEach(function (sid) { total++; if (DB.getSession(sec + '|' + d + '|' + c.pid + '|' + sid)) taken++; }); }); });
    const pend = DB.timetables().filter(function (t) { return t.status === 'pending'; }).length;
    const cols = SUBJECTS.length + 1;
    let grid = '<div class="hh"></div>' + SUBJECTS.map(function (s) { return '<div class="hh">' + h(s.short) + '</div>'; }).join('') + '<div class="hh"><b>Overall</b></div>';
    DB.SECTIONS.concat([null]).forEach(function (sec) {
      grid += '<div class="rh">' + (sec ? 'Section ' + sec : 'All') + '</div>';
      SUBJECTS.concat([null]).forEach(function (s) {
        const sm = DB.sectionSummary(sec, s ? s.id : null);
        const id = (sec || '*') + ':' + (s ? s.id : '*');
        const tip = (sec ? 'Section ' + sec : 'All sections') + ' · ' + (s ? s.short : 'all subjects') + ': ' + pctTxt(sm.pct) + ' average, ' + sm.below + ' of ' + sm.n + ' students below ' + THR + '%';
        grid += '<button class="cell ' + (UI.heatSel === id ? 'sel' : '') + '" style="' + heatStyle(sm.pct) + '" data-act="heat" data-sec="' + (sec || '') + '" data-sid="' + (s ? s.id : '') + '" data-tip="' + h(tip) + '" aria-label="' + h(tip) + '">' + (sm.pct === null ? '–' : sm.pct.toFixed(0)) + (sm.pct < THR ? '<span class="flag">' + ic('alert', 11) + '</span>' : '') + '</button>';
      });
    });
    return '<div class="page-h"><div><h1>' + h(DB.DEPT.name) + '</h1><p>Semester ' + DB.DEPT.sem + ' · ' + DB.SECTIONS.length + ' sections · as of ' + fmtDate(d) + '</p></div></div>' +
      '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Department attendance</div><div class="v">' + pctTxt(all.pct) + '</div><div class="s">target ' + THR + '%</div></div>' +
      '<div class="card kpi"><div class="k">Students below ' + THR + '%</div><div class="v" style="color:var(--bad-text)">' + all.below + '</div><div class="s">of ' + all.n + '</div></div>' +
      '<div class="card kpi"><div class="k">Attendance taken today</div><div class="v">' + taken + ' / ' + total + '</div><div class="s">classes published</div></div>' +
      '<div class="card kpi"><div class="k">Timetables awaiting approval</div><div class="v">' + pend + '</div><div class="s"><a href="#/hod/timetable">Manage timetables</a></div></div></div>' +
      '<section class="card"><div class="card-h"><h2>Sections × subjects</h2><span class="sp"></span><span class="small muted">Tap a square for the students behind it</span></div>' +
      '<div style="overflow-x:auto"><div class="heat" style="grid-template-columns:auto repeat(' + cols + ',minmax(48px,1fr));min-width:620px">' + grid + '</div></div>' + heatLegend() + '</section>';
  }
  function heatSheet(sec, sid) {
    const list = (sec ? DB.sectionStudents(sec) : DB.students().filter(function (s) { return DB.SECTIONS.indexOf(s.section) >= 0; })).map(function (st) {
      const t = DB.tallyStudent(st), p = sid ? t.per[sid] : { held: t.held, att: t.att, rem: t.rem };
      return { st: st, held: p.held, att: p.att, pct: p.held ? p.att / p.held * 100 : null, need: needToReach(p.att, p.held, THR), bud: DB.budget(p.att, p.held, p.rem) };
    }).filter(function (x) { return x.pct !== null && x.pct < THR; }).sort(function (a, b) { return a.pct - b.pct; });
    const title = (sec ? 'Section ' + sec : 'All sections') + ' · ' + (sid ? SUBJ[sid].short : 'All subjects');
    UI.defaulters = { title: title, list: list, sid: sid };
    return '<div class="row" style="margin-bottom:6px"><h2 style="font-size:20px">' + h(title) + '</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' +
      '<p class="muted small" style="margin-bottom:14px">' + list.length + ' student' + (list.length === 1 ? '' : 's') + ' below ' + THR + '%, lowest first.</p>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Student</th><th class="r">%</th><th class="r">Attend next</th><th class="r">Recoverable</th></tr></thead><tbody>' +
        list.map(function (x) { return '<tr class="click" data-act="stu-sheet" data-usn="' + x.st.usn + '"><td>' + h(x.st.name) + '<div class="small faint">' + x.st.usn + ' · ' + x.st.section + '</div></td><td class="r"><span class="pill below num">' + pctTxt(x.pct) + '</span></td><td class="r num">' + x.need + '</td><td class="r">' + (x.bud >= 0 ? '<span class="pill ok">Yes</span>' : '<span class="pill below">No</span>') + '</td></tr>'; }).join('') +
        '</tbody></table></div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn sm" data-act="dl-def">' + ic('down', 14) + 'Download list (CSV)</button></div>' : '<div class="empty"><b>Nobody below ' + THR + '%</b>Nice.</div>');
  }

  function hodStudents() {
    const q = UI.q.toLowerCase();
    const all = DB.students().filter(function (s) { return !q || (s.name + ' ' + s.usn + ' ' + s.section).toLowerCase().indexOf(q) >= 0; });
    const mentorOf = function (st) { const m = DB.MENTORS.filter(function (m) { return m.section === st.section && st.roll > m.from && st.roll <= m.to; })[0]; return m ? m.name : '–'; };
    const rows = all.slice(0, 200).map(function (st) {
      const t = DB.tallyStudent(st);
      return '<tr class="click" data-act="stu-sheet" data-usn="' + st.usn + '"><td class="mono small">' + st.usn + '</td><td>' + h(st.name) + (st.imported ? ' <span class="pill info">imported</span>' : '') + '</td><td>' + h(st.section) + '</td><td>' + h(st.batch || '') + '</td><td class="small">' + h(mentorOf(st)) + '</td><td class="r">' + (t.pct === null ? '<span class="faint small">no data yet</span>' : '<span class="pill ' + statusFor(t.pct, 5) + ' num">' + pctTxt(t.pct) + '</span>') + '</td></tr>';
    }).join('');
    return '<div class="page-h"><div><h1>Students</h1><p>' + DB.students().length + ' students. Bring in your existing records from Excel with Import.</p></div><span class="sp"></span><button class="btn pri" data-act="import">' + ic('upload') + 'Import from Excel / CSV</button></div>' +
      '<section class="card"><div class="row" style="margin-bottom:12px"><input class="in" style="flex:1" type="search" placeholder="Search by name, USN or section" value="' + h(UI.q) + '" data-act="search" aria-label="Search students"></div>' +
      '<div class="tbl-wrap" style="max-height:620px"><table class="tbl"><thead><tr><th>USN</th><th>Name</th><th>Sec</th><th>Batch</th><th>Mentor</th><th class="r">Attendance</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (all.length > 200 ? '<p class="small faint" style="margin-top:8px">Showing the first 200. Search to narrow down.</p>' : '') + '</section>';
  }

  /* ----- CSV import ----- */
  const SENSITIVE = /aadha?ar|address|father|mother|parent|guardian|income|caste|religion|category|blood|dob|birth|pan\b|bank|account/i;
  const COLMAP = { usn: /^(usn|reg|register|roll\s*no|enrol)/i, name: /^(student\s*)?name|full\s*name/i, section: /^(sec|section|class|div)/i, batch: /^(batch|lab)/i, email: /mail/i, phone: /phone|mobile|contact/i };
  function parseCSV(text) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',' || ch === '\t') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
  }
  function importSheet() {
    const I = UI.imp || {};
    let body = '';
    if (!I.rows) {
      body = '<div class="drop" id="drop"><p style="font-weight:700;font-size:16px;margin-bottom:6px">Drop a CSV file here</p><p class="small muted" style="margin-bottom:14px">In Excel: File → Save As → <b>CSV (Comma delimited)</b>. The file is read in your browser only.</p>' +
        '<label class="btn pri">' + ic('upload') + 'Choose file<input type="file" accept=".csv,.tsv,.txt" data-act="imp-file" hidden></label></div>' +
        '<p class="small muted" style="margin:14px 0 6px">Or paste rows copied from Excel (with the heading row):</p><textarea class="in" rows="5" id="imp-paste" placeholder="USN,Name,Section,Batch,Email&#10;4PR26AI201,Test Student,D,K1,test@example.com"></textarea>' +
        '<div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="imp-template">' + ic('down', 14) + 'Download a template</button><span class="sp"></span><button class="btn sm" data-act="imp-paste">Read pasted rows</button></div>';
    } else {
      const hd = I.head;
      const map = {}; Object.keys(COLMAP).forEach(function (k) { const i = hd.findIndex(function (x) { return COLMAP[k].test(x.trim()); }); if (i >= 0) map[k] = i; });
      const dropped = hd.filter(function (x) { return SENSITIVE.test(x); });
      const unused = hd.filter(function (x, i) { return !SENSITIVE.test(x) && Object.keys(map).every(function (k) { return map[k] !== i; }); });
      const recs = I.rows.map(function (r) { return { usn: (r[map.usn] || '').trim().toUpperCase(), name: (r[map.name] || '').trim(), section: (r[map.section] || '').trim().toUpperCase() || '?', batch: (r[map.batch] || '').trim().toUpperCase(), email: map.email !== undefined ? (r[map.email] || '').trim() : '', roll: 0 }; });
      const bad = recs.filter(function (r) { return !r.usn || !r.name; });
      const good = recs.filter(function (r) { return r.usn && r.name; });
      I.good = good;
      body = '<div class="steps"><span class="done">1 · File read</span><span class="on">2 · Check</span><span>3 · Import</span></div>' +
        '<p style="margin-bottom:10px"><b>' + good.length + '</b> students ready' + (bad.length ? ', <b style="color:var(--bad-text)">' + bad.length + '</b> rows skipped (missing USN or name)' : '') + '.</p>' +
        (map.usn === undefined || map.name === undefined ? '<p class="pill below" style="margin-bottom:10px">' + ic('alert') + 'Could not find a USN or Name column. Check your heading row.</p>' : '') +
        '<div class="small" style="margin-bottom:10px">' + Object.keys(map).map(function (k) { return '<span class="pill ok" style="margin:0 4px 4px 0">' + k + ' ← ' + h(hd[map[k]]) + '</span>'; }).join('') + '</div>' +
        (dropped.length ? '<div class="card" style="background:var(--warn-soft);border-color:transparent;box-shadow:none;padding:12px;margin-bottom:10px"><b class="small" style="color:var(--warn-text)">' + ic('shield', 14) + ' Left out for privacy:</b> <span class="small">' + dropped.map(h).join(', ') + '</span><div class="small muted" style="margin-top:4px">Present does not need these, so they are never stored.</div></div>' : '') +
        (unused.length ? '<p class="small faint" style="margin-bottom:10px">Not used: ' + unused.map(h).join(', ') + '</p>' : '') +
        '<div class="tbl-wrap" style="max-height:260px"><table class="tbl"><thead><tr><th>USN</th><th>Name</th><th>Sec</th><th>Batch</th></tr></thead><tbody>' + good.slice(0, 50).map(function (r) { return '<tr><td class="mono small">' + h(r.usn) + '</td><td>' + h(r.name) + '</td><td>' + h(r.section) + '</td><td>' + h(r.batch) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row" style="margin-top:14px"><button class="btn ghost" data-act="imp-back">Start over</button><span class="sp"></span><button class="btn pri" data-act="imp-go" ' + (good.length ? '' : 'disabled') + '>Import ' + good.length + ' students</button></div>';
    }
    return '<div class="row" style="margin-bottom:14px"><h2 style="font-size:20px">Import students</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' + body;
  }

  /* ----- timetable: edit / upload -> preview -> approval ----- */
  function slotLabel(sl) {
    if (!sl) return '';
    if (sl.k === 's') return SUBJ[sl.s] ? SUBJ[sl.s].short : '?' + sl.s;
    if (sl.k === 'b') return 'K1 ' + (SUBJ[sl.m.K1] || {}).short + ' / K2 ' + (SUBJ[sl.m.K2] || {}).short;
    return sl.l;
  }
  function slotVal(sl) { if (!sl) return ''; if (sl.k === 's') return 's:' + sl.s; if (sl.k === 'b') return 'b:' + sl.m.K1 + ':' + sl.m.K2; return 'n:' + sl.l; }
  function valSlot(v) {
    if (!v) return null;
    const p = v.split(':');
    if (p[0] === 's') return { k: 's', s: p[1] };
    if (p[0] === 'b') return { k: 'b', m: { K1: p[1], K2: p[2] } };
    return { k: 'n', l: p[1] };
  }
  const SLOT_OPTS = [['', '—']].concat(SUBJECTS.map(function (s) { return ['s:' + s.id, s.short]; })).concat([['b:chem:pp', 'Lab K1 CHEM / K2 PP'], ['b:pp:chem', 'Lab K1 PP / K2 CHEM'], ['n:T', 'Tutorial'], ['n:LIB', 'Library']]);
  function ttGrid(tt, opts) {
    opts = opts || {};
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    let g = '<div class="c hd"></div>' + DB.PERIODS.map(function (p) { return '<div class="c hd">P' + p.label + '<br>' + hm(p.start).replace(/ (am|pm)/, '') + '</div>'; }).join('');
    days.forEach(function (dn, d) {
      g += '<div class="c hd" style="display:grid;place-items:center">' + dn + '</div>';
      DB.PERIODS.forEach(function (p) {
        const sl = (tt[d] || {})[p.id];
        if (opts.edit) {
          g += '<select class="in sm" style="width:100%;padding:0 4px;font-size:12px" data-act="tt-cell" data-d="' + d + '" data-p="' + p.id + '" aria-label="' + dn + ' period ' + p.label + '">' + SLOT_OPTS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === slotVal(sl) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
        } else {
          const prev = opts.compare ? (opts.compare[d] || {})[p.id] : undefined;
          const chg = opts.compare && slotVal(prev) !== slotVal(sl);
          const bad = sl && ((sl.k === 's' && !SUBJ[sl.s]) || (sl.k === 'b' && (!SUBJ[sl.m.K1] || !SUBJ[sl.m.K2])));
          const col = sl && sl.k === 's' && SUBJ[sl.s] ? 'border-left:4px solid ' + sc(sl.s) : '';
          g += '<div class="c ' + (bad ? 'bad' : '') + (chg ? ' chg' : '') + (sl && sl.k === 'n' ? ' free' : '') + '" style="' + col + '"' + (chg ? ' title="Changed"' : '') + '>' + h(slotLabel(sl)) + '</div>';
        }
      });
    });
    return '<div style="overflow-x:auto"><div class="ttg" style="grid-template-columns:46px repeat(' + DB.PERIODS.length + ',minmax(78px,1fr));min-width:640px">' + g + '</div></div>';
  }
  function parseTTcsv(text) {
    // Day,P1,...,P7 ; cells: subject short (MATHS), "LAB K1 CHEM / K2 PP", T, LIB or blank
    const rows = parseCSV(text), out = {}, errs = [];
    const by = {}; SUBJECTS.forEach(function (s) { by[s.short.toUpperCase()] = s.id; });
    const DN = { MON: 0, TUE: 1, WED: 2, THU: 3, FRI: 4 };
    rows.forEach(function (r, ri) {
      const d = DN[(r[0] || '').trim().slice(0, 3).toUpperCase()];
      if (d === undefined) { if (ri) errs.push('Row ' + (ri + 1) + ': unknown day "' + r[0] + '"'); return; }
      out[d] = {};
      DB.PERIODS.forEach(function (p, i) {
        const v = (r[i + 1] || '').trim().toUpperCase();
        if (!v) return;
        const lab = v.match(/K1\W*([A-Z]+)\W+K2\W*([A-Z]+)/);
        if (lab) out[d][p.id] = { k: 'b', m: { K1: by[lab[1]] || lab[1].toLowerCase(), K2: by[lab[2]] || lab[2].toLowerCase() } };
        else if (v === 'T' || v === 'LIB' || v === 'FREE') out[d][p.id] = { k: 'n', l: v };
        else out[d][p.id] = { k: 's', s: by[v] || v.toLowerCase() };
      });
    });
    for (let d = 0; d < 5; d++) if (!out[d]) { out[d] = {}; errs.push('No row for ' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][d]); }
    return { tt: out, errs: errs };
  }
  function ttToCSV(tt) {
    const rows = [['Day'].concat(DB.PERIODS.map(function (p) { return 'P' + p.label; }))];
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach(function (dn, d) { rows.push([dn].concat(DB.PERIODS.map(function (p) { const sl = (tt[d] || {})[p.id]; return sl ? (sl.k === 'b' ? 'LAB ' + slotLabel(sl) : slotLabel(sl)) : ''; }))); });
    return csv(rows);
  }
  function hodTimetable() {
    const sec = UI.ttSec, cur = DB.ttFor(sec, DB.today());
    const mine = DB.timetables().slice().reverse();
    let editor;
    if (UI.ttStep === 0) {
      editor = '<div class="row wrapr"><button class="btn pri" data-act="tt-start">' + ic('pen') + 'Edit in a grid</button>' +
        '<label class="btn">' + ic('upload') + 'Upload CSV<input type="file" accept=".csv,.txt" data-act="tt-file" hidden></label>' +
        '<button class="btn" disabled title="Planned for a later version">' + ic('camera') + 'Scan a photo · later</button>' +
        '<button class="btn ghost sm" data-act="tt-template">' + ic('down', 14) + 'CSV template</button></div>';
    } else if (UI.ttStep === 1) {
      editor = '<div class="steps"><span class="on">1 · Edit</span><span>2 · Preview</span><span>3 · Approval</span></div>' + ttGrid(UI.ttDraft, { edit: true }) +
        '<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="tt-cancel">Cancel</button><span class="sp"></span><button class="btn pri" data-act="tt-preview">Preview changes ' + ic('right') + '</button></div>';
    } else {
      const bad = UI.ttErrs && UI.ttErrs.length;
      editor = '<div class="steps"><span class="done">1 · Edit</span><span class="on">2 · Preview</span><span>3 · Approval</span></div>' +
        (bad ? '<div class="pill below" style="margin-bottom:10px;white-space:normal">' + ic('alert') + h(UI.ttErrs.join('; ')) + '</div>' : '') +
        '<p class="small muted" style="margin-bottom:8px">Outlined cells changed. Red cells have a subject Present does not know.</p>' + ttGrid(UI.ttDraft, { compare: cur }) +
        '<div class="row wrapr" style="margin-top:12px"><button class="btn ghost" data-act="tt-start-keep">Back to edit</button><span class="sp"></span><label class="small muted row">Takes effect from <input class="in sm" type="date" id="tt-from" min="' + DB.today() + '" max="' + RANGE_END + '" value="' + (UI.ttFrom || addDays(DB.today(), 1)) + '"></label>' +
        '<button class="btn pri" data-act="tt-submit">Send to Principal for approval</button></div>';
    }
    return '<div class="page-h"><div><h1>Timetables</h1><p>Change a section\'s timetable: edit or upload, preview, then the Principal approves it.</p></div></div>' +
      '<section class="card"><div class="card-h"><div class="seg">' + DB.SECTIONS.map(function (x) { return '<button class="' + (sec === x ? 'on' : '') + '" data-act="tt-sec" data-v="' + x + '">Section ' + x + '</button>'; }).join('') + '</div><span class="sp"></span><span class="small muted">Current timetable</span></div>' +
      (UI.ttStep ? '' : ttGrid(cur)) + '<div style="margin-top:16px">' + editor + '</div></section>' +
      '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Submitted</h2></div>' +
      (mine.length ? '<div class="sess-list">' + mine.map(function (t) { return '<div class="sess" style="grid-template-columns:1fr auto"><span><b>Section ' + t.section + '</b> · from ' + fmtDate(t.from) + '<div class="small faint">' + new Date(t.at).toLocaleString() + ' · ' + h(t.by) + '</div></span><span class="pill ' + (t.status === 'approved' ? 'ok' : t.status === 'rejected' ? 'below' : 'edge') + '">' + (t.status === 'approved' ? 'Approved' : t.status === 'rejected' ? 'Sent back' : 'Waiting for Principal') + '</span></div>'; }).join('') + '</div>' : '<p class="small faint">Nothing submitted yet.</p>') + '</section>';
  }

  function activityList(log) {
    if (!log.length) return '<section class="card"><div class="empty"><b>Nothing yet</b>Actions taken in the demo show up here.</div></section>';
    return '<section class="card"><div class="sess-list">' + log.slice(0, 60).map(function (a) { return '<div class="sess" style="grid-template-columns:auto 1fr"><span class="avatar" style="width:30px;height:30px;font-size:11px">' + h(initials(a.who)) + '</span><span>' + h(a.what) + '<div class="small faint">' + h(a.who) + ' · ' + new Date(a.at).toLocaleString() + '</div></span></div>'; }).join('') + '</div></section>';
  }

  /* =================================================================
     PRINCIPAL
     ================================================================= */
  function principalCollege() {
    const g = DB.deptGrid();
    let n = 0, w = 0, below = 0;
    g.forEach(function (r) { r.sems.forEach(function (c) { n += c.n; w += c.pct * c.n; below += c.below; }); });
    const pend = DB.timetables().filter(function (t) { return t.status === 'pending'; }).length;
    let grid = '<div class="hh"></div>' + [1, 3, 5, 7].map(function (s) { return '<div class="hh">Sem ' + s + '</div>'; }).join('');
    g.forEach(function (r) {
      grid += '<div class="rh">' + h(r.dept.name) + '</div>';
      r.sems.forEach(function (c) {
        const tip = r.dept.name + ', semester ' + c.sem + ': ' + pctTxt(c.pct) + ' average, ' + c.below + ' of ' + c.n + ' below ' + THR + '%' + (c.live ? ' (live demo data, tap to open)' : ' (illustrative)');
        grid += '<button class="cell" style="' + heatStyle(c.pct) + (c.live ? ';outline:2px dashed var(--accent);outline-offset:2px' : '') + '" data-act="' + (c.live ? 'p-open' : 'p-cell') + '" data-tip="' + h(tip) + '" aria-label="' + h(tip) + '">' + c.pct.toFixed(0) + (c.pct < THR ? '<span class="flag">' + ic('alert', 11) + '</span>' : '') + '</button>';
      });
    });
    return '<div class="page-h"><div><h1>College overview</h1><p>Every department and semester, coloured by attendance.</p></div></div>' +
      '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">College attendance</div><div class="v">' + pctTxt(w / n) + '</div><div class="s">' + n.toLocaleString() + ' students</div></div>' +
      '<div class="card kpi"><div class="k">Below ' + THR + '%</div><div class="v" style="color:var(--bad-text)">' + below + '</div><div class="s">' + pctTxt(below / n * 100) + ' of students</div></div>' +
      '<div class="card kpi"><div class="k">Departments</div><div class="v">' + g.length + '</div></div>' +
      '<div class="card kpi"><div class="k">Approvals waiting</div><div class="v">' + pend + '</div><div class="s"><a href="#/principal/approvals">Open approvals</a></div></div></div>' +
      '<section class="card"><div class="card-h"><h2>Departments × semesters</h2><span class="sp"></span><span class="small muted">The dashed square is the live demo; tap it</span></div>' +
      '<div style="overflow-x:auto"><div class="heat" style="grid-template-columns:auto repeat(4,minmax(64px,1fr));min-width:420px">' + grid + '</div></div>' + heatLegend() +
      '<p class="small faint" style="margin-top:10px">Only AI & ML semester 1 is backed by sample student records in this demo; other squares are illustrative numbers.</p></section>';
  }
  function principalApprovals() {
    const list = DB.timetables().slice().reverse();
    const pending = list.filter(function (t) { return t.status === 'pending'; });
    return '<div class="page-h"><div><h1>Approvals</h1><p>Timetable changes sent by HODs.</p></div></div>' +
      (pending.length ? pending.map(function (t) {
        return '<section class="card" style="margin-bottom:16px"><div class="card-h"><h2>Section ' + t.section + ' · ' + h(DB.DEPT.name) + '</h2><span class="sp"></span><span class="pill edge">Waiting</span></div>' +
          '<p class="small muted" style="margin-bottom:10px">From ' + h(t.by) + ' · takes effect ' + fmtDate(t.from, true) + ' · outlined cells changed</p>' + ttGrid(t.grid, { compare: DB.ttFor(t.section, DB.today()) }) +
          '<div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn" data-act="tt-decide" data-id="' + t.id + '" data-ok="0">Send back</button><button class="btn good" data-act="tt-decide" data-id="' + t.id + '" data-ok="1">' + ic('check') + 'Approve</button></div></section>';
      }).join('') : '<section class="card"><div class="empty"><b>Inbox zero</b>No timetables waiting. Sign in as the HOD to send one.</div></section>') +
      (list.length > pending.length ? '<h3 style="margin:18px 0 8px">Decided</h3>' + activityList(list.filter(function (t) { return t.status !== 'pending'; }).map(function (t) { return { who: t.decidedBy || '', what: (t.status === 'approved' ? 'Approved' : 'Sent back') + ' timetable for section ' + t.section + ' from ' + fmtDate(t.from), at: t.at }; })) : '');
  }

  const VIEWS = {
    student: { home: studentHome, calendar: studentCalendar, marks: studentMarks, targets: studentTargets },
    teacher: { today: teacherToday, take: teacherTake, marks: teacherMarks, history: teacherHistory },
    mentor: { mentees: mentorView },
    hod: { overview: hodOverview, students: hodStudents, timetable: hodTimetable, activity: function () { return '<div class="page-h"><div><h1>Activity</h1><p>Everything published in the department (from this browser).</p></div></div>' + activityList(DB.audit()); } },
    principal: { college: principalCollege, approvals: principalApprovals, activity: function () { return '<div class="page-h"><div><h1>Activity</h1><p>Recent actions across the college (from this browser).</p></div></div>' + activityList(DB.audit()); } }
  };

  /* =================================================================
     SHEETS, CLOCK, CREDITS
     ================================================================= */
  function openSheet(html) {
    closeSheet();
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.dataset.act = 'close';
    const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.innerHTML = html;
    document.body.appendChild(bg); document.body.appendChild(sh);
    const f = sh.querySelector('button, input, textarea, select'); if (f) f.focus();
  }
  function closeSheet() { $$('.sheet, .sheet-bg').forEach(function (e) { e.remove(); }); }
  function refreshSheet(html) { const s = $('.sheet'); if (s) s.innerHTML = html; else openSheet(html); }

  function clockSheet() {
    const m = DB.nowMin();
    return '<div class="row" style="margin-bottom:10px"><h2 style="font-size:20px">Demo clock</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' +
      '<p class="muted small" style="margin-bottom:14px">Move the time of day to see the live timeline and “now” highlights change. The date stays ' + fmtDate(DB.today(), true) + '.</p>' +
      '<div class="bigval" id="clk-v">' + hm(m) + '</div><input class="slider" type="range" min="480" max="1020" step="5" value="' + Math.min(1020, Math.max(480, m)) + '" data-act="clk">' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="clk-real">Use real time</button><span class="sp"></span><button class="btn pri sm" data-act="close">Done</button></div>';
  }

  function credits() {
    const c = CREDITS;
    const el = document.createElement('div'); el.className = 'credits'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Credits');
    el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="ctl"><button data-act="cr-replay">Replay</button><button data-act="cr-close">Close</button></div>' +
      '<div class="roll"><div class="blk" style="margin-bottom:90px">' + logo().replace('<svg', '<svg width="72" height="72"') + '<h2>Present</h2><div class="sub">' + h(c.tagline) + '</div></div>' +
      '<div class="blk" style="margin-bottom:110px"><div class="role-t">' + h(c.creatorLine) + '</div><div class="nm star">' + h(c.creator) + '</div></div>' +
      c.blocks.map(function (b) { return '<div class="blk"><div class="role-t">' + h(b.role) + '</div>' + b.names.map(function (n) { return '<div class="nm" style="font-size:clamp(20px,3.6vw,30px)">' + h(n) + '</div>'; }).join('') + '</div>'; }).join('') +
      '<div class="blk" style="margin-top:120px"><div class="nm">' + h(c.closing) + '</div><div class="sub" style="margin-top:18px">© ' + new Date().getFullYear() + ' ' + h(c.creator) + '</div></div></div>';
    document.body.appendChild(el);
    const roll = el.querySelector('.roll');
    roll.addEventListener('animationend', function () { roll.classList.add('still'); });
    starfield(el.querySelector('canvas'), el);
    el.querySelector('[data-act="cr-close"]').focus();
  }
  function starfield(cv, host) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = cv.getContext('2d'); let W, H, stars = [];
    function size() { const r = Math.min(2, window.devicePixelRatio || 1); W = cv.width = host.clientWidth * r; H = cv.height = host.clientHeight * r; }
    size();
    for (let i = 0; i < 140; i++) stars.push({ x: Math.random(), y: Math.random(), z: Math.random() * 0.8 + 0.2, t: Math.random() * 6 });
    function frame() {
      if (!host.isConnected) return;
      ctx.clearRect(0, 0, W, H);
      stars.forEach(function (s) {
        s.y -= 0.0006 * s.z; if (s.y < 0) { s.y = 1; s.x = Math.random(); }
        s.t += 0.03;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.t)) * s.z;
        ctx.fillStyle = s.z > 0.85 ? '#ffd98a' : '#cfd8ff';
        ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.z * 1.8, 0, 6.283); ctx.fill();
      });
      requestAnimationFrame(frame);
    }
    window.addEventListener('resize', size);
    frame();
  }

  /* =================================================================
     EVENTS
     ================================================================= */
  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  document.addEventListener('mouseover', function (e) {
    const t = e.target.closest('[data-tip]');
    if (!t) { tip.classList.remove('on'); return; }
    tip.textContent = t.dataset.tip; tip.classList.add('on');
    const r = t.getBoundingClientRect();
    const x = Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2));
    const y = r.top - tip.offsetHeight - 8 < 8 ? r.bottom + 8 : r.top - tip.offsetHeight - 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  });
  window.addEventListener('scroll', function () { tip.classList.remove('on'); }, { passive: true });

  document.addEventListener('click', function (e) {
    const seat = e.target.closest('.seat');
    if (seat && UI.take) {
      const m = UI.take.marks[seat.dataset.usn];
      seat.style.transitionDelay = '0ms';
      setSeat(seat, m === 'p' ? 'a' : 'p'); buzz(); updateCounts(); return;
    }
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (el.tagName === 'SELECT' || el.tagName === 'INPUT' && el.type !== 'button') return;
    switch (a) {
      case 'pick': UI.pick = el.dataset.role; UI.loginErr = ''; render(); setTimeout(function () { const p = $('.picker'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 30); break;
      case 'login': ME = { role: UI.pick, id: el.dataset.id }; lsSet(LS_SESSION, JSON.stringify(ME)); UI.pick = null; go('#/' + ME.role); window.scrollTo(0, 0); break;
      case 'fill-login': $('#lg-email').value = el.dataset.email; $('#lg-pass').value = el.dataset.pass; $('#lg-err').textContent = ''; $('#lg-pass').focus(); break;
      case 'pw-toggle': { const i = $('#lg-pass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.textContent = show ? 'Hide' : 'Show'; el.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); break; }
      case 'signout': ME = null; lsSet(LS_SESSION, null); UI.take = null; go('#/'); break;
      case 'theme': { const t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; lsSet(LS_THEME, t); render(); break; }
      case 'credits': credits(); break;
      case 'cr-close': $('.credits').remove(); break;
      case 'cr-replay': $('.credits').remove(); credits(); break;
      case 'reset': if (confirm('Clear everything done in this demo (attendance taken, marks, notes, imports, timetables)?')) { DB.reset(); UI.take = null; toast('Demo data reset'); render(); } break;
      case 'clock': openSheet(clockSheet()); break;
      case 'clk-real': DB.setClock(null); refreshSheet(clockSheet()); rerenderBehind(); break;
      case 'close': closeSheet(); break;
      case 'month': { const d = dateOf(UI.month + '-01'); d.setMonth(d.getMonth() + (+el.dataset.d)); UI.month = keyOf(d).slice(0, 7); render(); break; }
      case 'open-sess': UI.take = null; go('#/teacher/take/' + encodeURIComponent(el.dataset.key)); window.scrollTo(0, 0); break;
      case 'all-present': $$('.seat').forEach(function (s, i) { s.style.transitionDelay = ((i % 8) * 25 + Math.floor(i / 8) * 40) + 'ms'; setSeat(s, 'p'); }); buzz(); updateCounts(); break;
      case 'clear-marks': $$('.seat').forEach(function (s) { s.style.transitionDelay = '0ms'; setSeat(s, ''); }); updateCounts(); break;
      case 'publish': {
        const s = findSession(el.dataset.key);
        const absent = Object.keys(UI.take.marks).filter(function (u) { return UI.take.marks[u] === 'a'; });
        DB.saveSession(s, absent, meObj().name); UI.take = null;
        toast('Published · ' + absent.length + ' absent. Students can see it now.'); go('#/teacher/today'); break;
      }
      case 'msec': UI.mSec = el.dataset.v; render(); break;
      case 'save-marks': {
        const me = meObj(), sid = me.subjects[0], vals = {}; let bad = 0;
        const max = { ia1: 25, ia2: 25, ia3: 25, asg: 10, prj: 15 }[UI.mField];
        $$('#marks-tbl input').forEach(function (i) {
          const v = i.value.trim(); i.style.borderColor = '';
          if (v === '') { vals[i.dataset.usn] = ''; return; }
          const n = Number(v); if (!isFinite(n) || n < 0 || n > max) { bad++; i.style.borderColor = 'var(--bad)'; return; }
          vals[i.dataset.usn] = n;
        });
        if (bad) { toast(bad + ' mark' + (bad > 1 ? 's are' : ' is') + ' outside 0–' + max + '. Fix the red boxes.'); break; }
        DB.saveMarks(sid, UI.mSec, UI.mField, vals, me.name); toast('Marks published for section ' + UI.mSec); break;
      }
      case 'mfilter': UI.mFilter = el.dataset.v; render(); break;
      case 'mentee': openSheet(studentSheet(el.dataset.usn, true)); break;
      case 'stu-sheet': openSheet(studentSheet(el.dataset.usn, ME.role === 'mentor')); break;
      case 'add-note': { const t = $('#note-txt').value.trim(); if (!t) break; DB.addNote(el.dataset.usn, t, meObj().name); refreshSheet(studentSheet(el.dataset.usn, true)); toast('Note saved'); break; }
      case 'heat': UI.heatSel = (el.dataset.sec || '*') + ':' + (el.dataset.sid || '*'); $$('.heat .cell').forEach(function (c) { c.classList.remove('sel'); }); el.classList.add('sel'); openSheet(heatSheet(el.dataset.sec || null, el.dataset.sid || null)); break;
      case 'dl-def': { const D = UI.defaulters; download('defaulters-' + D.title.replace(/\W+/g, '-').toLowerCase() + '.csv', csv([['USN', 'Name', 'Section', 'Attendance %', 'Attend next to recover']].concat(D.list.map(function (x) { return [x.st.usn, x.st.name, x.st.section, x.pct.toFixed(1), x.need]; })))); break; }
      case 'import': UI.imp = {}; openSheet(importSheet()); bindDrop(); break;
      case 'imp-template': download('present-students-template.csv', 'USN,Name,Section,Batch,Email\n4PR26AI201,Example Student,D,K1,example@college.edu\n'); break;
      case 'imp-paste': { const t = $('#imp-paste').value; if (t.trim()) readImport(t); break; }
      case 'imp-back': UI.imp = {}; refreshSheet(importSheet()); bindDrop(); break;
      case 'imp-go': DB.importStudents(UI.imp.good, meObj().name); toast(UI.imp.good.length + ' students imported'); UI.imp = null; closeSheet(); render(); break;
      case 'tt-sec': UI.ttSec = el.dataset.v; UI.ttStep = 0; render(); break;
      case 'tt-start': UI.ttDraft = JSON.parse(JSON.stringify(DB.ttFor(UI.ttSec, DB.today()))); UI.ttErrs = []; UI.ttStep = 1; render(); break;
      case 'tt-start-keep': UI.ttStep = 1; render(); break;
      case 'tt-cancel': UI.ttStep = 0; render(); break;
      case 'tt-preview': UI.ttStep = 2; render(); break;
      case 'tt-template': download('timetable-section-' + UI.ttSec + '.csv', ttToCSV(DB.ttFor(UI.ttSec, DB.today()))); break;
      case 'tt-submit': {
        if (UI.ttErrs && UI.ttErrs.length && !confirm('There are problems in this timetable. Send anyway?')) break;
        const from = $('#tt-from').value || addDays(DB.today(), 1);
        DB.submitTimetable(UI.ttSec, UI.ttDraft, from, meObj().name); UI.ttStep = 0; toast('Sent to the Principal'); render(); break;
      }
      case 'tt-decide': DB.decideTimetable(el.dataset.id, el.dataset.ok === '1', meObj().name); toast(el.dataset.ok === '1' ? 'Approved. The new timetable is live from its start date.' : 'Sent back to the HOD'); render(); break;
      case 'p-open': openSheet('<div class="row" style="margin-bottom:10px"><h2 style="font-size:20px">AI & ML · Semester 1</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' + DB.SECTIONS.map(function (s) { const m = DB.sectionSummary(s); return '<div class="sess" style="grid-template-columns:1fr auto;margin-bottom:8px" data-tip=""><span><b>Section ' + s + '</b><div class="small faint">' + m.below + ' of ' + m.n + ' below ' + THR + '%</div></span><span class="pill ' + statusFor(m.pct, 5) + '">' + pctTxt(m.pct) + '</span></div>'; }).join('') + '<p class="small faint" style="margin-top:8px">The HOD view has the full subject-by-section heatmap.</p>'); break;
      case 'p-cell': toast('Illustrative square: only AI & ML semester 1 has sample records in this demo.'); break;
    }
  });
  document.addEventListener('submit', function (e) {
    const f = e.target;
    if (f.dataset.form !== 'staff-login') return;
    e.preventDefault();
    const email = f.email.value, pass = f.password.value;
    const err = $('#lg-err');
    if (!email.trim() || !pass) { err.textContent = 'Enter your email and password.'; return; }
    const acct = DB.login(email, pass);
    if (!acct) { err.textContent = 'That email and password don\'t match. Check the demo logins.'; f.password.value = ''; f.password.focus(); return; }
    ME = { role: acct.role, id: acct.id }; lsSet(LS_SESSION, JSON.stringify(ME)); UI.pick = null; UI.loginErr = '';
    toast('Signed in as ' + acct.name); go('#/' + ME.role); window.scrollTo(0, 0);
  });
  document.addEventListener('input', function (e) {
    const el = e.target, a = el.dataset.act;
    if (a === 'tgt') { UI.tgt = +el.value; rerenderKeepFocus('[data-act=tgt]'); }
    else if (a === 'ext') { UI.ext = +el.value; rerenderKeepFocus('[data-act=ext]'); }
    else if (a === 'clk') { DB.setClock(+el.value); $('#clk-v').textContent = hm(+el.value); rerenderBehind(); }
    else if (a === 'search') { UI.q = el.value; rerenderKeepFocus('[data-act=search]'); }
  });
  document.addEventListener('change', function (e) {
    const el = e.target, a = el.dataset.act;
    if (a === 'mfield') { UI.mField = el.value; render(); }
    else if (a === 'tt-cell') { const v = valSlot(el.value); if (!UI.ttDraft[el.dataset.d]) UI.ttDraft[el.dataset.d] = {}; if (v) UI.ttDraft[el.dataset.d][el.dataset.p] = v; else delete UI.ttDraft[el.dataset.d][el.dataset.p]; }
    else if (a === 'tt-file' && el.files[0]) { const r = new FileReader(); r.onload = function () { const p = parseTTcsv(String(r.result)); UI.ttDraft = p.tt; UI.ttErrs = p.errs; UI.ttStep = 2; render(); }; r.readAsText(el.files[0]); }
    else if (a === 'imp-file' && el.files[0]) { const r = new FileReader(); r.onload = function () { readImport(String(r.result)); }; r.readAsText(el.files[0]); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('.credits')) $('.credits').remove(); else closeSheet(); }
  });
  function readImport(text) {
    const rows = parseCSV(text.replace(/^﻿/, ''));
    if (rows.length < 2) { toast('Need a heading row and at least one student'); return; }
    UI.imp = { head: rows[0], rows: rows.slice(1) };
    refreshSheet(importSheet());
  }
  function bindDrop() {
    const d = $('#drop'); if (!d) return;
    d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('over'); });
    d.addEventListener('dragleave', function () { d.classList.remove('over'); });
    d.addEventListener('drop', function (e) { e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) { const r = new FileReader(); r.onload = function () { readImport(String(r.result)); }; r.readAsText(f); } });
  }
  function rerenderKeepFocus(sel) {
    const pos = document.activeElement && document.activeElement.selectionStart;
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
    const el = $(sel); if (el) { el.focus(); if (pos !== undefined && el.setSelectionRange && el.type === 'search') el.setSelectionRange(pos, pos); }
  }
  function rerenderBehind() {
    // re-render the page under an open sheet without closing it
    const sh = $('.sheet'), bg = $('.sheet-bg');
    const y = window.scrollY;
    if (sh) { sh.remove(); bg.remove(); }
    const R = parseRoute();
    if (ME && meObj()) { $('#app').innerHTML = header(R) + '<main class="wrap">' + (VIEWS[ME.role][R.tab] || VIEWS[ME.role][ROLES[ME.role].tabs[0][0]])(R) + '</main>' + footer(); after(R); }
    window.scrollTo(0, y);
    if (sh) { document.body.appendChild(bg); document.body.appendChild(sh); }
  }

  /* ---------- start ---------- */
  const th = lsGet(LS_THEME); if (th) document.documentElement.dataset.theme = th;
  window.addEventListener('hashchange', function () { render(); });
  render();
  // keep the "now" highlight moving
  setInterval(function () { if (ME && !$('.sheet') && !$('.credits') && (ME.role === 'student' || ME.role === 'teacher') && parseRoute().tab !== 'take' && !document.activeElement.matches('input,select,textarea')) rerenderBehind(); }, 60000);
})();
