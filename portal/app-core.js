/* =====================================================================
   Present demo, part 1: helpers, sign-in, the app shell, walkthrough,
   inbox, notifications and credits. build.py joins portal/app-*.js into
   one script (in the order core, student, staff, events).
   ===================================================================== */

/* ------------------------------------------------------------------
   CREDITS: edit this block to change the closing credits.
   ------------------------------------------------------------------ */
const CREDITS = {
  creator: 'Pradyumna Bailey',
  creatorLine: 'Designed, built and dreamt up by',
  tagline: 'Every class, accounted for.',
  blocks: [
    { role: 'Made for', names: ['Students, parents, teachers and the people who run the college'] },
    { role: 'Built with', names: ['Plain HTML, CSS and JavaScript', 'Hosted on GitHub Pages'] },
    { role: 'Special thanks', names: ['Everyone who tested the early versions'] }
  ],
  closing: 'Thank you for being Present.'
};

const MINP = DB.MIN;
const SUBJ = DB.SUBJ, SEC = DB.SEC;
const LS_SESSION = 'present.demo.session';
const LS_THEME = 'present.portal.theme';
const LS_PHONE = 'present.demo.phone';

/* ---------- tiny helpers ---------- */
const $ = function (s, r) { return (r || document).querySelector(s); };
const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
const h = esc; // from core.js
function pctTxt(p, d) { return p === null || p === undefined || !isFinite(p) ? '–' : p.toFixed(d === undefined ? 1 : d) + '%'; }
function hm(m) { const hh = Math.floor(m / 60), mm = m % 60, h12 = ((hh + 11) % 12) + 1; return h12 + ':' + (mm < 10 ? '0' : '') + mm + (hh < 12 ? ' AM' : ' PM'); }
function stTime(s) { return hm(DB.stMin(s)); }
function stWhen(s) {
  const d = DB.stDate(s), t = DB.today();
  const day = d === t ? 'Today' : d === addDays(t, -1) ? 'Yesterday' : d === addDays(t, 1) ? 'Tomorrow' : DB.fmtShort(d);
  return day + ', ' + stTime(s);
}
function initials(n) { return String(n).replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/, '').split(/\s+/).map(function (x) { return x[0]; }).slice(0, 2).join('').toUpperCase(); }
function firstName(n) { return String(n).replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/, '').split(' ')[0]; }
function sc(sid) { return 'var(--sc' + (SUBJ[sid] ? SUBJ[sid].color : 0) + ')'; }
function statusFor(pct, bud) { if (pct === null) return 'none'; if (pct < MINP) return 'below'; return bud <= 2 ? 'edge' : 'ok'; }
function statusPill(st) {
  const m = { ok: ['check', 'On track'], edge: ['alert', 'Little room'], below: ['alert', 'Below ' + MINP + '%'], none: ['minus', 'No classes yet'] }[st];
  return '<span class="pill ' + st + '">' + ic(m[0]) + m[1] + '</span>';
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2800); }
function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* no-op */ } }
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* no-op */ } }
function download(name, data, type) {
  const b = data instanceof Blob ? data : new Blob([data], { type: type || 'text/csv' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v === null || v === undefined ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); }
function secLabel(id) { return SEC[id] ? SEC[id].label : id; }
function kb(n) { return n >= 1024 ? (n / 1024).toFixed(1) + ' MB' : n + ' KB'; }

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
  spark: '<path d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4M3.4 3.4l2.2 2.2M10.4 10.4l2.2 2.2M12.6 3.4l-2.2 2.2M5.6 10.4l-2.2 2.2"/>',
  building: '<path d="M2.5 13.5h11M3.5 13.5V4l4.5-2 4.5 2v9.5M6 6.5h.1M10 6.5h.1M6 9h.1M10 9h.1M7 13.5v-2.5h2v2.5"/>',
  book: '<path d="M2.5 3.5c2-.8 3.8-.8 5.5.5 1.7-1.3 3.5-1.3 5.5-.5v9c-2-.8-3.8-.8-5.5.5-1.7-1.3-3.5-1.3-5.5-.5z"/><path d="M8 4v9"/>',
  bell: '<path d="M4 11.5V7.2a4 4 0 018 0v4.3l1.2 1.3H2.8z"/><path d="M6.6 14a1.5 1.5 0 002.8 0"/>',
  menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
  file: '<path d="M4 1.8h5l3.5 3.5v8.4a.8.8 0 01-.8.8H4a.8.8 0 01-.8-.8V2.6a.8.8 0 01.8-.8z"/><path d="M9 1.8v3.5h3.5"/>',
  pin: '<path d="M6 2.5h4l-.6 3.8 2.3 2.2H4.3l2.3-2.2z"/><path d="M8 8.5v5"/>',
  search: '<circle cx="7" cy="7" r="4.3"/><path d="M10.2 10.2l3.3 3.3"/>',
  lock: '<rect x="3.3" y="7" width="9.4" height="6.8" rx="1.3"/><path d="M5.3 7V5.2a2.7 2.7 0 015.4 0V7"/>',
  phone: '<rect x="4.5" y="1.8" width="7" height="12.4" rx="1.6"/><path d="M7.2 12.1h1.6"/>',
  megaphone: '<path d="M2.5 6.5v3h2l5 3v-9l-5 3z"/><path d="M11.8 5.8a3 3 0 010 4.4"/>',
  cloud: '<path d="M4.5 12.5a3 3 0 01-.3-6 4 4 0 017.6 1.1 2.5 2.5 0 01-.3 4.9z"/><path d="M8 7.5v4M6.3 9.8L8 11.5l1.7-1.7"/>',
  clip: '<path d="M10.8 5.2L6 10a1.4 1.4 0 002 2l5-5a2.8 2.8 0 00-4-4L4 8a4.2 4.2 0 006 6l3.5-3.5"/>',
  heart: '<path d="M8 13.5S2.5 10.2 2.5 6.3A2.8 2.8 0 018 4.8a2.8 2.8 0 015.5 1.5c0 3.9-5.5 7.2-5.5 7.2z"/>',
  wallet: '<rect x="2" y="4" width="12" height="9.5" rx="1.6"/><path d="M2 6.8h12M10.5 9.6h1.5"/><path d="M4 4l6.5-2 1 2"/>',
  quiz: '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M6.4 6.4a1.7 1.7 0 113 1.1c-.6.5-1.2.8-1.2 1.6M8.2 11.2v.1"/>',
  photo: '<rect x="2" y="3.5" width="12" height="9.5" rx="1.6"/><circle cx="6" cy="7" r="1.2"/><path d="M14 11l-3.5-3.5L4 13"/>',
  settings: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1"/>'
};
function ic(n, sz) { return '<svg class="ic" viewBox="0 0 16 16" width="' + (sz || 16) + '" height="' + (sz || 16) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
const PLANE = '<svg class="plane" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 00-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" transform="rotate(90 12 12)"/></svg>';
function logo(sz) { return '<svg viewBox="0 0 32 32" ' + (sz ? 'width="' + sz + '" height="' + sz + '"' : '') + ' aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2240c0"/><stop offset="1" stop-color="#6a3fd6"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M9 16.5l4.8 4.8L23.5 11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
function isDark() { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }

/* ---------- device detection (for the walkthrough and "set up from") ---------- */
const UA = navigator.userAgent || '';
const IS_IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/.test(UA);
const STANDALONE = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function iosVersion() { const m = UA.match(/OS (\d+)_(\d+)/); return m ? +m[1] + (+m[2]) / 100 : null; }
function deviceName() {
  const os = /iPhone/.test(UA) ? 'iPhone' : /iPad/.test(UA) || (IS_IOS && !/iPhone/.test(UA)) ? 'iPad' : IS_ANDROID ? 'Android phone' : /Windows/.test(UA) ? 'Windows PC' : /Mac/.test(UA) ? 'Mac' : /Linux/.test(UA) ? 'Linux PC' : 'Unknown device';
  const br = /Edg\//.test(UA) ? 'Edge' : /Firefox|FxiOS/.test(UA) ? 'Firefox' : /CriOS|Chrome/.test(UA) ? 'Chrome' : /Safari/.test(UA) ? 'Safari' : 'Browser';
  return os + ' · ' + br;
}
function guessPhone() { const s = lsGet(LS_PHONE); if (s) return s; return IS_IOS ? 'ios' : 'android'; }

/* ---------- roles ---------- */
const ROLES = {
  student: { name: 'Student', glyph: 'book', color: 'linear-gradient(135deg,#2240c0,#6a3fd6)', blurb: 'Your day, bunk runway, notes, quizzes, exams and fees.' },
  parent: { name: 'Parent', glyph: 'heart', color: 'linear-gradient(135deg,#d55181,#eb6834)', blurb: 'Everything your ward sees, with your own PIN.' },
  teacher: { name: 'Teacher', glyph: 'grid', color: 'linear-gradient(135deg,#0e8ab8,#14895c)', blurb: 'Attendance, uploads, quizzes, doubts and announcements.' },
  mentor: { name: 'Mentor', glyph: 'users', color: 'linear-gradient(135deg,#c98500,#eb6834)', blurb: 'Insights on your mentees, notes, and flags to the class teacher and HOD.' },
  hod: { name: 'HOD', glyph: 'shield', color: 'linear-gradient(135deg,#6250d6,#2a78d6)', blurb: 'Department heatmap, records, feedback and teachers.' },
  principal: { name: 'Principal', glyph: 'building', color: 'linear-gradient(135deg,#0e1a2e,#44536a)', blurb: 'The whole college at a glance.' },
  admin: { name: 'College admin', glyph: 'settings', color: 'linear-gradient(135deg,#8a8f2a,#c98500)', blurb: 'Records, PINs, exams, fees, break times and the calendar.' },
  accounts: { name: 'Accounts office', glyph: 'wallet', color: 'linear-gradient(135deg,#14895c,#0e8ab8)', blurb: 'Fee uploads from the fee software.' }
};
/* navigation, grouped. Each item: [tab, label, icon, short label for the phone bar] */
function navFor(role) {
  const me = meObj();
  if (role === 'student' || role === 'parent') return {
    bottom: ['home', 'subjects', 'attendance', 'inbox'],
    groups: [
      ['', [['home', 'Home', 'home'], ['inbox', 'Inbox', 'bell']]],
      ['Study', [['subjects', 'Subjects & notes', 'book', 'Subjects'], ['quizzes', 'Quizzes', 'quiz'], ['exams', 'Exams & hall ticket', 'file', 'Exams']]],
      ['Progress', [['attendance', 'Attendance', 'check'], ['marks', 'Marks', 'star'], ['targets', 'Targets', 'target']]],
      ['College', [['news', 'Announcements', 'megaphone'], ['calendar', 'Calendar & timetable', 'cal', 'Calendar'], ['fees', 'Fees', 'wallet']]],
      ['Ask & tell', [['requests', 'Leave notes & doubts', 'pen', 'Requests'], ['feedback', 'Feedback', 'heart']]]
    ] };
  if (role === 'mentor') return { bottom: ['mentees', 'flags', 'inbox'], groups: [['Mentoring', [['mentees', 'Mentees', 'users'], ['flags', 'Flags', 'alert'], ['inbox', 'Inbox', 'bell']]]] };
  const teach = [['classes', 'Classes & attendance', 'grid', 'Classes'], ['library', 'Uploads', 'upload'], ['quizzes', 'Quizzes', 'quiz'], ['marks', 'Marks entry', 'pen', 'Marks']];
  const talk = [['inbox', 'Inbox', 'bell'], ['announce', 'Announce', 'megaphone']];
  if (role === 'teacher') {
    const studs = [];
    if (me && me.classOf) { studs.push(['myclass', 'My class', 'users']); studs.push(['exams', 'Exam documents', 'file', 'Exams']); }
    studs.push(['records', 'Attendance records', 'list', 'Records']); studs.push(['feedback', 'My feedback', 'heart', 'Feedback']);
    return { bottom: ['classes', 'inbox', 'library', 'quizzes'], groups: [['Teaching', teach], ['Students', studs], ['Talk', talk], ['Me', [['setup', 'My subjects', 'settings']]]] };
  }
  if (role === 'hod') return { bottom: ['overview', 'inbox', 'classes', 'quizzes'], groups: [
    ['Department', [['overview', 'Department', 'shield'], ['flags', 'Flags', 'alert'], ['records', 'Attendance records', 'list', 'Records'], ['feedback', 'Feedback', 'heart'], ['teachers', 'Teachers', 'users'], ['timetable', 'Timetable', 'cal']]],
    ['Teaching', teach], ['Talk', talk]] };
  if (role === 'principal') return { bottom: ['college', 'records', 'fees', 'announce'], groups: [['College', [['college', 'College', 'building'], ['records', 'Attendance records', 'list', 'Records'], ['fees', 'Fees', 'wallet'], ['approvals', 'Approvals', 'inbox']]], ['Talk', [['announce', 'Announce', 'megaphone'], ['activity', 'Activity', 'list']]]] };
  if (role === 'admin') return { bottom: ['students', 'arecords', 'exams', 'fees'], groups: [['Records', [['students', 'Students & PINs', 'users', 'Students'], ['arecords', 'Attendance records', 'list', 'Records'], ['exams', 'Exams & hall tickets', 'file', 'Exams'], ['fees', 'Fees', 'wallet']]], ['Settings', [['breaks', 'Break times', 'clock'], ['acal', 'Calendar', 'cal'], ['staff', 'Staff', 'shield'], ['activity', 'Activity', 'list']]]] };
  if (role === 'accounts') return { bottom: ['fees', 'activity'], groups: [['Fees', [['fees', 'Fees', 'wallet'], ['activity', 'Upload log', 'list', 'Log']]]] };
  return { bottom: [], groups: [] };
}
function tabsFor(role) { const out = []; navFor(role).groups.forEach(function (g) { g[1].forEach(function (t) { out.push(t); }); }); return out; }
function tabDef(role, tab) { return tabsFor(role).filter(function (t) { return t[0] === tab; })[0]; }
function hasInbox() { return ME && ['student', 'parent', 'teacher', 'hod', 'mentor'].indexOf(ME.role) >= 0; }

/* ---------- the signed-in person ---------- */
let ME = null;
try { ME = JSON.parse(lsGet(LS_SESSION) || 'null'); if (ME && ME.exp < Date.now()) ME = null; } catch (e) { ME = null; }
function meObj() {
  if (!ME) return null;
  if (ME.role === 'student' || ME.role === 'parent') return DB.student(ME.usn);
  return DB.staff(ME.id);
}
function userKey() { return !ME ? '' : ME.role === 'student' ? 'S:' + ME.usn : ME.role === 'parent' ? 'P:' + ME.usn : ME.role === 'mentor' ? 'M:' + ME.id : ME.id; }
/* open flags waiting for this person (mentor: their own unresolved flags) */
function openFlagCount() {
  if (!ME || isLearner()) return 0;
  const me = meObj(), role = ME.role === 'teacher' ? 'teacher' : ME.role;
  return DB.flagsVisible(me, role).filter(function (f) { return ME.role === 'mentor' ? f.status !== 'resolved' : f.status === 'open'; }).length;
}
function isLearner() { return ME && (ME.role === 'student' || ME.role === 'parent'); }
function signIn(o) {
  ME = Object.assign(o, { exp: Date.now() + 90 * 864e5 }); // each device stays signed in for 90 days
  lsSet(LS_SESSION, JSON.stringify(ME));
  UI.login = null; UI.take = null; UI.ann = null; UI.up = null;
  go('#/' + ME.role); window.scrollTo(0, 0);
  setTimeout(function () { if (!DB.walkDone(userKey())) openWalk(0); else if (!o.silent) offerWalk(); }, 60);
}
function signOut() {
  ME = null; lsSet(LS_SESSION, null);
  Object.assign(UI, { login: null, take: null, up: null, ann: null, setupDraft: null, hodDraft: null, ttStep: 0, ibFilter: 'all', subjQ: '', recQ: '', mSubj: null, mSec: null, tgtMode: 'sgpa', photos: {}, qzIdx: 0, qzDraft: null, exSec: null, exRows: null, feeQ: '', feePrev: null, pdQ: '', pdUsn: null, sibF: 'all', clsDate: null });
  go('#/');
}

const UI = { photos: {}, qzIdx: 0, qzDraft: null, exSec: null, exRows: null, feeQ: '', feePrev: null, pdQ: '', pdUsn: null, sibF: 'all', clsDate: null, login: null, month: null, tgtMode: 'sgpa', tgt: 8, ext: 70, ibFilter: 'all', q: '', subjQ: '', mSec: null, mSubj: null, mField: 'ia3', ttSec: 'CSE-3A', ttDraft: null, ttStep: 0, heatSem: 3, take: null, up: null, ann: null, recQ: '', walk: null };

function parseRoute() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  return { role: p[0] || '', tab: p[1] || '', arg: decodeURIComponent(p.slice(2).join('/')) };
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

/* ---------- shell ---------- */
function inboxItems() {
  if (!ME) return [];
  if (isLearner()) return DB.inboxFor(meObj());
  if (hasInbox()) return DB.staffInbox(meObj(), ME.role);
  return [];
}
function unreadCount() { const k = userKey(); return inboxItems().filter(function (i) { return !DB.isRead(k, i.id); }).length; }
/* small counters shown next to nav items */
function navBadge(tab) {
  if (tab === 'inbox') return unreadCount();
  if (!ME) return 0;
  const me = meObj();
  if (tab === 'flags' || (tab === 'myclass' && ME.role === 'teacher')) return openFlagCount();
  if (tab === 'quizzes' && isLearner()) return DB.quizzesFor(me).filter(function (q) { const s = DB.quizState(q), a = DB.attemptOf(q, me.usn); return (s === 'open' || (s === 'closing' && a && !a.submitted)) && !(a && a.submitted); }).length;
  if (tab === 'fees' && isLearner()) return DB.feesOf(me).filter(function (f) { return f.paid < f.amount && f.due <= addDays(DB.today(), 7); }).length;
  if (tab === 'approvals') return DB.timetables().filter(function (t) { return t.status === 'pending'; }).length;
  return 0;
}
function badgeHtml(n) { return n ? '<span class="tab-badge">' + (n > 99 ? '99+' : n) + '</span>' : ''; }
function header(R) {
  const me = meObj(), roleDef = ROLES[ME.role], nav = navFor(ME.role), tabs = tabsFor(ME.role);
  const now = DB.nowMin();
  const unread = hasInbox() ? unreadCount() : 0;
  const who = isLearner() ? (ME.role === 'parent' ? 'Parent of ' + me.name : me.name) : me.name;
  const sub = isLearner() ? me.usn + ' · ' + secLabel(me.section) : (me.title || roleDef.name + (me.dept ? ' · ' + me.dept : ''));
  const bottom = nav.bottom.map(function (k) { return tabDef(ME.role, k); }).filter(Boolean);
  const more = tabs.length > bottom.length;
  const inBottom = bottom.some(function (t) { return t[0] === R.tab; });
  const side = '<aside class="side" aria-label="Sections"><div class="side-in">' + nav.groups.map(function (g) {
    return (g[0] ? '<div class="side-h">' + g[0] + '</div>' : '') + g[1].map(function (t) { return '<a href="#/' + ME.role + '/' + t[0] + '" class="' + (R.tab === t[0] ? 'on' : '') + '">' + ic(t[2], 17) + '<span>' + t[1] + '</span>' + badgeHtml(navBadge(t[0])) + '</a>'; }).join('');
  }).join('') + '</div></aside>';
  return '<div class="demo-strip"><span class="hide-s">Demo with made-up sample data · ' + h(DB.COLLEGE.name) + '</span><span class="show-s">Demo · made-up data</span></div>' +
    (IS_IOS && !STANDALONE && isLearner() && !lsGet('present.iosStripHidden') ? '<div class="ios-strip">' + ic('phone', 14) + '<span>Open Present from your Home Screen to get notifications.</span> <button data-act="walk-open" data-step="1">How?</button><button class="x" data-act="ios-hide" aria-label="Hide this tip">' + ic('x', 13) + '</button></div>' : '') +
    '<header class="top"><div class="top-in">' +
    '<a class="brand" href="#/' + ME.role + '" aria-label="Present home">' + logo() + '<span>Present</span></a>' +
    '<span class="pill info hide-m">' + roleDef.name + '</span><span class="sp"></span>' +
    '<button class="clock" data-act="clock" title="Demo clock: change the time of day">' + ic('clock', 14) + hm(now) + '</button>' +
    (hasInbox() ? '<a class="btn icon ghost bell" href="#/' + ME.role + '/inbox" aria-label="Inbox, ' + unread + ' unread">' + ic('bell', 19) + (unread ? '<span class="badge">' + (unread > 99 ? '99+' : unread) + '</span>' : '') + '</a>' : '') +
    '<button class="btn icon ghost hide-m" data-act="theme" aria-label="Switch light or dark">' + ic(isDark() ? 'sun' : 'moon') + '</button>' +
    '<button class="who" data-act="menu" aria-label="Your account and settings"><span class="avatar">' + h(initials(me.name)) + '</span><span class="who-t"><b>' + h(who) + '</b><span>' + h(sub) + '</span></span></button>' +
    '</div></header>' + side +
    '<nav class="mob-nav" aria-label="Sections">' +
    bottom.map(function (t) { const b = navBadge(t[0]); return '<a href="#/' + ME.role + '/' + t[0] + '" class="' + (R.tab === t[0] ? 'on' : '') + '" aria-label="' + h(t[1]) + (b ? ', ' + b + ' new' : '') + '"><span class="mn-ic">' + ic(t[2], 20) + (b ? '<i class="mn-dot">' + (b > 9 ? '9+' : b) + '</i>' : '') + '</span><span>' + (t[3] || t[1]) + '</span></a>'; }).join('') +
    (more ? '<a href="#/' + ME.role + '/more" class="' + (!inBottom ? 'on' : '') + '"><span class="mn-ic">' + ic('grid', 20) + '</span><span>More</span></a>' : '') +
    '</nav>';
}
/* the "More" page: every section as big tiles, plus settings (made for phones) */
function morePage() {
  const me = meObj(), nav = navFor(ME.role);
  const tile = function (t) { const b = navBadge(t[0]); return '<a class="tile" href="#/' + ME.role + '/' + t[0] + '"><span class="tile-ic">' + ic(t[2], 22) + '</span><span>' + t[1] + '</span>' + badgeHtml(b) + '</a>'; };
  const item = function (act, icon, label, extra) { return '<button class="tile" data-act="' + act + '"' + (extra || '') + '><span class="tile-ic">' + ic(icon, 22) + '</span><span>' + label + '</span></button>'; };
  return '<div class="page-h"><div><h1>Everything</h1><p>' + h(ME.role === 'parent' ? 'Parent of ' + me.name : me.name) + ' · ' + ROLES[ME.role].name + '</p></div></div>' +
    nav.groups.map(function (g) { return '<section class="more-group">' + (g[0] ? '<h2>' + g[0] + '</h2>' : '') + '<div class="tiles">' + g[1].map(tile).join('') + '</div></section>'; }).join('') +
    '<section class="more-group"><h2>Settings</h2><div class="tiles">' +
    (isLearner() ? item('mute-open', 'settings', 'Notifications') + item('account', 'lock', 'Account & security') : '') +
    (ME.role === 'teacher' && me.mentorOf ? item('switch-role', 'users', 'Mentor view', ' data-role="mentor"') : '') + (ME.role === 'mentor' ? item('switch-role', 'grid', 'Teacher view', ' data-role="teacher"') : '') +
    item('walk-open', 'phone', 'Setup guide') + item('theme', isDark() ? 'sun' : 'moon', isDark() ? 'Light mode' : 'Dark mode') + item('clock', 'clock', 'Demo clock') +
    (ME.role === 'student' ? '<a class="tile" href="tracker.html"><span class="tile-ic">' + ic('ext', 22) + '</span><span>Personal tracker</span></a>' : '') +
    item('credits', 'spark', 'Credits') + item('signout', 'out', 'Log out') + '</div></section>';
}
function footer() {
  return '<footer class="wrap foot"><span>Present · ' + h(DB.COLLEGE.name) + ' (sample college)</span>' +
    '<span class="row wrapr"><button data-act="walk-open">Setup guide</button><button data-act="reset">Reset demo data</button><button data-act="credits">Credits ' + ic('spark', 13) + '</button></span></footer>';
}

function render() {
  closeSheet();
  const R = parseRoute();
  const app = $('#app');
  document.body.classList.remove('has-bottom', 'has-side', 'focus');
  if (!ME || !meObj() || R.role !== ME.role) {
    if (ME && meObj() && R.role !== ME.role) { location.replace('#/' + ME.role); return; }
    ME = null; app.innerHTML = landing(); document.title = 'Present'; afterLanding(); return;
  }
  const tabs = tabsFor(ME.role);
  if (!R.tab) R.tab = tabs[0][0];
  if (ME.role === 'teacher' && !DB.teachingConfirmed(ME.id) && R.tab !== 'setup') { location.replace('#/teacher/setup'); return; }
  document.body.classList.add('has-bottom', 'has-side');
  const views = VIEWS[ME.role];
  const fn = R.tab === 'more' ? morePage : (views[R.tab] && tabDef(ME.role, R.tab)) ? views[R.tab] : views[tabs[0][0]];
  const view = fn(R);
  app.innerHTML = header(R) + '<main class="wrap">' + view + '</main>' + footer();
  if ($('#qz-timer')) document.body.classList.add('focus');
  const td = tabDef(ME.role, R.tab);
  document.title = (td ? td[1] + ' · ' : '') + 'Present';
  after(R);
}
function after(R) {
  requestAnimationFrame(function () {
    $$('[data-ring]').forEach(function (el) { el.style.strokeDashoffset = el.dataset.ring; });
    $$('[data-plane]').forEach(function (el) { el.style.left = el.dataset.plane; });
  });
  if ($('#seats')) updateCounts();
  if ($('#qz-timer')) tickQuizTimer();
  if (R.tab === 'attendance' && R.arg) { const el = document.getElementById('day-' + R.arg); if (el) { el.classList.add('flash'); setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 50); } }
  if (R.tab === 'subjects' && R.arg) { const fid = R.arg.split('/')[1]; const el = fid && document.getElementById('f-' + fid); if (el) { el.classList.add('flash'); setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 50); } }
  if (R.tab === 'news' && R.arg) { const el = document.getElementById('a-' + R.arg); if (el) { el.classList.add('flash'); setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 50); } }
  syncBadge();
}

/* =================================================================
   LANDING + SIGN-IN
   ================================================================= */
function landing() {
  let ticks = '';
  for (let i = 0; i < 60; i++) ticks += '<i class="' + (DB.hash('t' + i) < 0.12 ? 'a' : '') + '" style="animation-delay:' + (i * 0.05).toFixed(2) + 's"></i>';
  const roles = ['student', 'parent', 'teacher', 'mentor', 'hod', 'principal'].map(function (k) {
    const r = ROLES[k];
    return '<button class="role ' + (UI.login && UI.login.role === k ? 'sel' : '') + '" data-act="pick" data-role="' + k + '"><div class="glyph" style="background:' + r.color + '">' + ic(r.glyph, 22) + '</div><span class="go">' + ic('right') + '</span><h3>' + r.name + '</h3><p>' + r.blurb + '</p></button>';
  }).join('');
  return '<div class="demo-strip"><span class="hide-s">Demo with made-up sample data · ' + h(DB.COLLEGE.name) + '</span><span class="show-s">Demo · made-up data</span></div>' +
    '<header class="top"><div class="wrap top-in"><a class="brand" href="#/">' + logo() + '<span>Present</span></a><span class="sp"></span>' +
    '<a class="btn ghost sm hide-s" href="tracker.html">' + ic('ext', 14) + 'Personal tracker</a>' +
    '<button class="btn icon ghost" data-act="theme" aria-label="Switch light or dark">' + ic(isDark() ? 'sun' : 'moon') + '</button></div></header>' +
    '<main class="wrap land">' +
    '<section class="land-hero"><div><span class="eyebrow">' + ic('spark', 14) + 'Attendance · Notes · Marks · Targets</span>' +
    '<h1>Every class,<br><em>accounted for.</em></h1>' +
    '<p class="lede">One place for the whole college. Teachers take attendance in seconds and post notes once for every section. Students and parents see attendance, marks, notes and announcements the moment they are published.</p>' +
    '<div class="row wrapr" style="margin-top:22px"><button class="btn pri" data-act="pick" data-role="student">Sign in as a student ' + ic('right') + '</button><button class="btn" data-act="pick" data-role="teacher">Sign in as a teacher</button></div></div>' +
    '<div aria-hidden="true"><div class="tickboard">' + ticks + '</div><div class="tick-cap"><span>CSE 5A · PERIOD 3</span><span>30 SEATS</span></div></div></section>' +
    '<h2 style="font-size:22px;margin-top:20px" id="who">Who are you today?</h2>' +
    '<div class="roles">' + roles + '</div>' + (UI.login ? loginCard() : '') +
    '<p class="small muted" style="margin-top:12px">College office? <button class="linkbtn" data-act="pick" data-role="admin">College admin</button> · <button class="linkbtn" data-act="pick" data-role="accounts">Accounts office</button></p>' +
    '<div class="features">' +
    '<div class="feature"><b>Bunk runway</b><p>Every subject shows how many of the remaining classes you can miss and still finish at ' + MINP + '%.</p></div>' +
    '<div class="feature"><b>Notes in one place</b><p>Modules 1 to 5, question banks, assignments and projects, sorted by subject. No more scrolling WhatsApp.</p></div>' +
    '<div class="feature"><b>A calm inbox</b><p>Absences arrive in three batches a day, at the end of each break. Announcements arrive at once.</p></div>' +
    '</div></main>' + '<footer class="wrap foot" style="margin-top:30px"><span>Present · a demo for ' + h(DB.COLLEGE.name) + '</span><span class="row"><a href="tracker.html" class="small">Personal tracker</a><button data-act="credits">Credits ' + ic('spark', 13) + '</button></span></footer>';
}
function demoUsns() {
  const out = [];
  DB.SECTIONS.forEach(function (s, i) {
    const list = DB.sectionStudents(s.id);
    if (i % 2 === 0) out.push(list[1]);
    if (i === 2) out.push(list.filter(function (x) { return x.base < 0.76; })[0]);
    if (i === 0) out.push(list[14]);
  });
  return out.filter(Boolean);
}
function loginCard() {
  const L = UI.login, role = L.role;
  const head = '<div class="card-h"><h2>' + (role === 'parent' ? 'Parent sign in' : ROLES[role].name + ' sign in') + '</h2><span class="sp"></span><span class="pill info">Demo</span></div>';
  if (role === 'student' || role === 'parent') {
    let form;
    const usn = L.usn ? DB.student(L.usn) : null;
    if (!usn) {
      form = '<form class="login-form" data-form="usn" novalidate>' + (role === 'parent' ? '<p class="small muted">Enter your ward\'s USN. Parents get their own PIN, separate from the student\'s.</p>' : '') +
        '<label class="fld"><span>' + (role === 'parent' ? 'Your ward\'s USN' : 'USN') + '</span><input class="in mono up" name="usn" id="lg-usn" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="4DT24CS001" value="' + h(L.typed || '') + '" required></label>' +
        '<p class="lg-err" role="alert">' + h(L.err || '') + '</p><button class="btn pri wide" type="submit">Continue ' + ic('right') + '</button></form>';
    } else {
      const who = role === 'parent' ? 'parent' : 'student';
      const acct = DB.account(usn.usn, who);
      const lock = DB.lockState(usn.usn, who);
      const top = '<div class="usn-chip"><span class="avatar">' + h(initials(usn.name)) + '</span><span><b>' + (role === 'parent' ? 'Parent of ' : '') + h(usn.name) + '</b><span class="mono">' + usn.usn + ' · ' + secLabel(usn.section) + '</span></span><button type="button" class="btn sm ghost" data-act="lg-back">Change</button></div>';
      if (!acct) {
        form = '<form class="login-form" data-form="claim" novalidate>' + top +
          '<div class="note-card">' + ic('lock', 15) + '<span><b>First time on Present?</b> Set a 4-digit PIN and a hint only you would understand. ' + (role === 'parent' ? 'This is your own parent PIN.' : 'Your parent sets their own PIN separately.') + '</span></div>' +
          '<label class="fld"><span>New 4-digit PIN</span>' + pinBoxes('pin1') + '</label>' +
          '<label class="fld"><span>Type it again</span>' + pinBoxes('pin2') + '</label>' +
          '<label class="fld"><span>PIN hint</span><input class="in" name="hint" maxlength="60" placeholder="e.g. Grandma\'s house number" required></label>' +
          '<p class="small faint">The hint is shown only after a wrong try, and can\'t contain the PIN. A forgotten PIN is reset by the college office.</p>' +
          '<p class="lg-err" role="alert">' + h(L.err || '') + '</p><button class="btn pri wide" type="submit">Set PIN and sign in</button></form>';
      } else {
        form = '<form class="login-form" data-form="pin" novalidate>' + top +
          '<label class="fld"><span>' + (role === 'parent' ? 'Parent PIN' : 'PIN') + '</span>' + pinBoxes('pin', lock.locked) + '</label>' +
          (lock.locked ? '<div class="note-card bad">' + ic('lock', 15) + '<span><b>Locked for ' + Math.ceil(lock.left / 60000) + ' min</b> after 5 wrong tries. Ask the college office if you have forgotten the PIN.</span></div>' : '') +
          (L.hint && !lock.locked ? '<div class="note-card">' + ic('alert', 15) + '<span><b>Hint:</b> ' + h(L.hint) + '<br><span class="small faint">' + (5 - L.fails) + ' tr' + (5 - L.fails === 1 ? 'y' : 'ies') + ' left before a 15-minute lock.</span></span></div>' : '') +
          '<p class="lg-err" role="alert">' + h(L.err || '') + '</p><button class="btn pri wide" type="submit" ' + (lock.locked ? 'disabled' : '') + '>Sign in ' + ic('right') + '</button>' +
          '<p class="small faint">Set up ' + stWhen(acct.at) + ' on ' + h(acct.device) + '.</p></form>';
      }
    }
    const list = demoUsns().map(function (s) {
      const a = DB.account(s.usn, role === 'parent' ? 'parent' : 'student');
      return '<button type="button" class="acct" data-act="fill-usn" data-usn="' + s.usn + '"><span class="avatar">' + h(initials(s.name)) + '</span><span><b>' + h(s.name) + '</b><span class="mono">' + s.usn + ' · ' + secLabel(s.section) + '</span><span>' + (a ? 'PIN ' + DB.DEMO_PIN : '<em class="newtag">New: not set up yet</em>') + '</span></span></button>';
    }).join('');
    return '<div class="card picker">' + head + '<div class="login-grid">' + form + '<div class="demo-creds"><b class="small">Demo ' + (role === 'parent' ? 'wards' : 'students') + '</b><p class="small faint" style="margin:2px 0 10px">Made-up accounts. Set-up ones use PIN <b class="mono">' + DB.DEMO_PIN + '</b>; "new" ones let you try the first-time flow.</p>' + list + '</div></div></div>';
  }
  const accts = DB.STAFF.filter(function (s) { return role === 'mentor' ? !!s.mentorOf : s.role === role; });
  return '<div class="card picker">' + head + '<div class="login-grid"><form class="login-form" data-form="staff" novalidate>' +
    '<label class="fld"><span>College email</span><input class="in" type="email" name="email" id="lg-email" autocomplete="username" required placeholder="name@college.edu"></label>' +
    '<label class="fld"><span>Password</span><span class="pw"><input class="in" type="password" name="password" id="lg-pass" autocomplete="current-password" required><button type="button" class="btn sm ghost" data-act="pw-toggle" aria-label="Show password">Show</button></span></label>' +
    '<p class="lg-err" id="lg-err" role="alert">' + h(UI.login.err || '') + '</p>' +
    '<button class="btn pri wide" type="submit">Sign in ' + ic('right') + '</button><p class="small faint">' + (role === 'mentor' ? 'Mentors are teachers who look after a group of students. They sign in with their usual college email.' : 'Staff sign in with an email and password because they can change records.') + '</p></form>' +
    '<div class="demo-creds"><b class="small">Demo logins</b><p class="small faint" style="margin:2px 0 10px">Made-up accounts. Tap one to fill the form.</p>' +
    accts.map(function (a) { return '<button type="button" class="acct" data-act="fill-login" data-email="' + h(a.email) + '" data-pass="' + h(a.password) + '"><span class="avatar">' + h(initials(a.name)) + '</span><span><b>' + h(a.name) + '</b><span class="mono">' + h(a.email) + '</span><span class="mono">Password: ' + h(a.password) + '</span>' + (role === 'mentor' ? '<span>Mentor of ' + a.mentorOf.map(function (g) { return secLabel(g.section) + ' (' + g.from + '–' + g.to + ')'; }).join(', ') + '</span>' : a.dept ? '<span>' + (a.role === 'hod' ? 'Head of ' : '') + a.dept + (a.classOf ? ' · class teacher of ' + secLabel(a.classOf) : '') + '</span>' : '') + '</span></button>'; }).join('') +
    '</div></div></div>';
}
function pinBoxes(name, disabled) {
  return '<span class="pinbox' + (disabled ? ' off' : '') + '" data-pin="' + name + '"><span class="pin-cells" aria-hidden="true"><i class="next"></i><i></i><i></i><i></i></span><input class="pin-in" name="' + name + '" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="4-digit PIN" ' + (disabled ? 'disabled' : '') + '></span>';
}
function afterLanding() {
  const f = $('.login-form input:not([disabled])');
  if (f && UI.login && UI.login.focus) { f.focus(); UI.login.focus = false; }
  $$('.pinbox input').forEach(syncPinDots);
}
function syncPinDots(inp) { const n = inp.value.length; $$('.pin-cells i', inp.parentNode).forEach(function (d, i) { d.classList.toggle('on', i < n); d.classList.toggle('next', i === Math.min(n, 3)); }); }

/* =================================================================
   WALKTHROUGH (first sign-in on each device; replay from the menu)
   ================================================================= */
function offerWalk() {
  const el = document.createElement('div'); el.className = 'offer';
  el.innerHTML = '<span>Welcome back. Show the setup guide?</span><button class="btn sm pri" data-act="walk-open">Show</button><button class="btn sm ghost" data-act="offer-x">Not now</button>';
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 9000);
}
function openWalk(step) {
  UI.walk = { step: step || 0, phone: guessPhone(), tour: 0 };
  drawWalk();
}
function walkSteps() { return isLearner() ? ['phone', 'home', 'notify', 'pin', 'tour'] : ['phone', 'home', 'notify', 'tour']; }
function drawWalk() {
  let el = $('.walk');
  if (!el) { el = document.createElement('div'); el.className = 'walk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Setup guide'); document.body.appendChild(el); }
  const W = UI.walk, steps = walkSteps(), s = steps[W.step];
  const ios = W.phone === 'ios';
  let body = '';
  if (s === 'phone') {
    body = '<h2>Let\'s set up Present</h2><p class="muted">Two minutes, once per phone. Which phone are you using?</p>' +
      '<div class="phone-pick"><button class="' + (ios ? 'on' : '') + '" data-act="walk-phone" data-v="ios">' + appleGlyph() + '<b>iPhone</b><span>Safari</span></button><button class="' + (!ios ? 'on' : '') + '" data-act="walk-phone" data-v="android">' + androidGlyph() + '<b>Android</b><span>Chrome</span></button></div>' +
      '<p class="small faint">We guessed ' + (guessPhone() === 'ios' ? 'iPhone' : 'Android') + ' from this device. You can switch.</p>';
  } else if (s === 'home') {
    body = '<h2>Add Present to your Home Screen</h2><p class="muted">It then opens like an app, full screen, and can send notifications.</p>' +
      '<ol class="steps-list">' + (ios
        ? '<li><span class="n">1</span><span>Open this link in <b>Safari</b>.</span></li><li><span class="n">2</span><span>Tap the <b>Share</b> button ' + shareGlyph() + ' at the bottom.</span></li><li><span class="n">3</span><span>Scroll and tap <b>Add to Home Screen</b>, then <b>Add</b>.</span></li><li><span class="n">4</span><span>Close Safari and open <b>Present</b> from the new icon.</span></li>'
        : '<li><span class="n">1</span><span>Open this link in <b>Chrome</b>.</span></li><li><span class="n">2</span><span>Tap the menu <b>⋮</b> at the top right.</span></li><li><span class="n">3</span><span>Tap <b>Install app</b> or <b>Add to Home screen</b>.</span></li><li><span class="n">4</span><span>Open <b>Present</b> from the new icon.</span></li>') + '</ol>' +
      (STANDALONE ? '<div class="note-card ok">' + ic('check', 15) + '<span>You\'re already using the Home Screen app.</span></div>' : (window.deferredInstall && !ios ? '<button class="btn pri" data-act="install">' + ic('down') + 'Install Present now</button>' : ''));
  } else if (s === 'notify') {
    const perm = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
    const v = iosVersion();
    body = '<h2>Turn on notifications</h2><p class="muted">' + (isLearner() ? 'Absences arrive at 10:25, 1:15 and the end of the day. Announcements arrive at once.' : 'Get told when approvals or replies need you.') + '</p>' +
      (ios && v && v < 16.04 ? '<div class="note-card bad">' + ic('alert', 15) + '<span>This iPhone runs iOS ' + v.toFixed(1).replace('.0', '') + '. Notifications need iOS 16.4 or later, so they won\'t arrive, but everything still shows up in your inbox.</span></div>' : '') +
      (ios && !STANDALONE && IS_IOS ? '<div class="note-card">' + ic('phone', 15) + '<span>On iPhone this only works from the Home Screen app. Add it first (previous step), then turn notifications on from there.</span></div>' : '') +
      (perm === 'granted' ? '<div class="note-card ok">' + ic('check', 15) + '<span>Notifications are on.</span></div><button class="btn" data-act="test-notify">Send a test notification</button>'
        : perm === 'denied' ? '<div class="note-card bad">' + ic('alert', 15) + '<span><b>Notifications are blocked.</b> ' + (ios ? 'Open the iPhone <b>Settings</b> app → <b>Notifications</b> → <b>Present</b> → turn on <b>Allow Notifications</b>.' : 'In Chrome, tap the lock icon next to the address (or long-press the Present icon → <b>App info</b>) → <b>Notifications</b> → <b>Allow</b>.') + '</span></div>'
          : perm === 'unsupported' ? '<div class="note-card">' + ic('alert', 15) + '<span>This browser can\'t show notifications here. Your inbox still keeps everything.</span></div>'
            : '<button class="btn pri" data-act="ask-notify">' + ic('bell') + 'Turn on notifications</button><p class="small faint" style="margin-top:8px">If you tap "Don\'t Allow", this guide shows how to switch it on later in Settings.</p>');
  } else if (s === 'pin') {
    const st = meObj(), a = DB.account(st.usn, ME.role === 'parent' ? 'parent' : 'student');
    body = '<h2>Your PIN and hint</h2><div class="note-card ok">' + ic('check', 15) + '<span>Your ' + (ME.role === 'parent' ? 'parent ' : '') + 'PIN is set' + (a && a.preset ? ' (demo PIN ' + DB.DEMO_PIN + ')' : '') + '. You\'ll stay signed in on this phone for 90 days.</span></div>' +
      '<ul class="tick-list"><li>The hint shows only after a wrong try.</li><li>5 wrong tries lock the account for 15 minutes.</li><li>Forgot it? The college office resets it. It can\'t be reset from the app.</li><li>See who set up the ' + (ME.role === 'parent' ? 'student' : 'parent') + ' account in Menu → Account &amp; security.</li></ul>';
  } else if (s === 'tour') {
    const cards = isLearner() ? [
      ['Bunk runway', 'Green tiles are classes you can still miss and finish at ' + MINP + '%. Red ones you must attend first.', 'home'],
      ['Bell and inbox', 'Everything lands here with the time it was delivered, even if you missed the notification.', 'bell'],
      ['Subjects', 'Notes and question banks for Modules 1 to 5, plus assignments and projects. Save files for offline reading.', 'book'],
      ['Targets', 'Pick a target SGPA or CGPA and see the exam marks you need in each subject.', 'target']
    ] : ME.role === 'mentor' ? [
      ['Your mentees', 'Worst first, with attendance and internal marks side by side, and a weekly trend line.', 'users'],
      ['Insights', 'Each student\'s page spells out what needs attention: low subjects, weak internals, a falling trend.', 'spark'],
      ['Notes', 'Keep notes after every conversation. Staff can read them; students and parents can\'t.', 'pen'],
      ['Flag it', 'Flag a student to their class teacher and the HOD. You see when they acknowledge and resolve it.', 'alert']
    ] : [
      ['Tap the seat', 'Everyone starts unmarked. Mark all present, tap the absentees, publish.', 'grid'],
      ['Upload once', 'Pick the subject and module, tick the sections. One file reaches all of them.', 'upload'],
      ['Announce', 'Post to the sections you are in charge of. See how many have seen it.', 'megaphone'],
      ['Batches', 'Absences go to students at 10:25, 1:15 and the end of the day, so you can fix mistakes first.', 'clock']
    ];
    body = '<h2>Quick tour</h2><div class="tour" id="tour">' + cards.map(function (c, i) { return '<div class="tour-card ' + (i === W.tour ? 'on' : '') + '"><div class="tour-ic">' + ic(c[2], 34) + '</div><b>' + c[0] + '</b><p>' + c[1] + '</p></div>'; }).join('') + '</div>' +
      '<div class="tour-dots">' + cards.map(function (c, i) { return '<button class="' + (i === W.tour ? 'on' : '') + '" data-act="tour-go" data-i="' + i + '" aria-label="Card ' + (i + 1) + '"></button>'; }).join('') + '</div>';
  }
  const last = W.step === steps.length - 1;
  el.innerHTML = '<div class="walk-card"><div class="walk-top"><span class="walk-prog">' + steps.map(function (x, i) { return '<i class="' + (i <= W.step ? 'on' : '') + '"></i>'; }).join('') + '</span><button class="btn sm ghost" data-act="walk-skip">Skip</button></div>' +
    '<div class="walk-body">' + body + '</div><div class="walk-foot">' + (W.step ? '<button class="btn ghost" data-act="walk-prev">' + ic('left') + 'Back</button>' : '<span></span>') +
    '<button class="btn pri" data-act="walk-next">' + (last ? 'Done' : (s === 'tour' && W.tour < 3 ? 'Next card' : 'Next')) + (last ? '' : ' ' + ic('right')) + '</button></div></div>';
  const tour = $('#tour');
  if (tour) {
    let x0 = null;
    tour.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    tour.addEventListener('touchend', function (e) { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { UI.walk.tour = Math.max(0, Math.min(3, UI.walk.tour + (dx < 0 ? 1 : -1))); drawWalk(); } x0 = null; });
  }
}
function closeWalk() { const el = $('.walk'); if (el) el.remove(); if (ME) DB.setWalkDone(userKey()); UI.walk = null; }
function appleGlyph() { return '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8C7 7.2 5.5 8.1 4.7 9.6c-1.7 2.9-.4 7.2 1.2 9.5.8 1.1 1.7 2.4 2.9 2.4 1.2-.1 1.6-.8 3-.8s1.8.8 3 .8c1.3 0 2.1-1.2 2.8-2.3.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.9zM14.1 5.5c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z"/></svg>'; }
function androidGlyph() { return '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M7 9h10a1 1 0 011 1v7a1 1 0 01-1 1h-1v2.5a1.5 1.5 0 01-3 0V18h-2v2.5a1.5 1.5 0 01-3 0V18H7a1 1 0 01-1-1v-7a1 1 0 011-1zm-3 .5a1.5 1.5 0 013 0v5a1.5 1.5 0 01-3 0zm13 0a1.5 1.5 0 013 0v5a1.5 1.5 0 01-3 0zM7.2 8a4.8 4.8 0 019.6 0zM8.6 3.2l1 1.6M15.4 3.2l-1 1.6" stroke="currentColor" stroke-width="1"/></svg>'; }
function shareGlyph() { return '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px" aria-hidden="true"><path d="M8 10V2M5 4.8L8 2l3 2.8M4.5 7H3.5v7h9V7h-1"/></svg>'; }

/* =================================================================
   INBOX + NOTIFICATIONS
   ================================================================= */
const CATS = { attendance: ['Attendance', 'check', 'var(--bad)'], announcements: ['Announcements', 'megaphone', 'var(--accent)'], material: ['Study material', 'book', 'var(--sc2)'], assignments: ['Assignments', 'pen', 'var(--sc1)'], marks: ['Marks', 'star', 'var(--sc5)'], timetable: ['Timetable & calendar', 'cal', 'var(--sc6)'], exams: ['Exams', 'file', 'var(--sc3)'], fees: ['Fees', 'wallet', 'var(--sc7)'], quizzes: ['Quizzes', 'quiz', 'var(--sc4)'], doubts: ['Doubts & leave', 'pen', 'var(--sc0)'] };
const FILTERS = [['all', 'All'], ['attendance', 'Attendance'], ['announcements', 'Announcements'], ['material', 'Subjects'], ['assignments', 'Assignments'], ['exams', 'Exams'], ['fees', 'Fees'], ['quizzes', 'Quizzes'], ['doubts', 'Doubts'], ['other', 'Marks & calendar']];
function inboxView() {
  const st = meObj(), k = userKey();
  const all = DB.inboxFor(st);
  const today = DB.today();
  let list = all.filter(function (i) { return UI.ibFilter === 'all' || i.cat === UI.ibFilter || (UI.ibFilter === 'other' && (i.cat === 'marks' || i.cat === 'timetable')); });
  const pinned = list.filter(function (i) { return i.pinned && (!i.expires || i.expires >= today); });
  list = list.filter(function (i) { return pinned.indexOf(i) < 0; });
  const unread = all.filter(function (i) { return !DB.isRead(k, i.id); }).length;
  const pend = DB.pendingAbsences(st);
  const mute = DB.muted(k);
  const row = function (i) {
    const c = CATS[i.cat], read = DB.isRead(k, i.id);
    const isMuted = (i.cat === 'material' && mute.material) || (i.cat === 'assignments' && mute.assignments);
    return '<button class="ib-item ' + (read ? 'read' : '') + (i.urgent ? ' urgent' : '') + (i.pinned ? ' pinned' : '') + '" data-act="ib-open" data-id="' + h(i.id) + '">' +
      '<span class="ib-ic" style="--c:' + c[2] + '">' + ic(c[1], 16) + '</span>' +
      '<span class="ib-main"><span class="ib-t">' + (i.urgent ? '<span class="pill below sm">Urgent</span> ' : '') + (i.pinned ? '<span class="pill info sm">' + ic('pin', 11) + 'Pinned</span> ' : '') + h(i.title) + '</span>' +
      '<span class="ib-b">' + h(i.body) + '</span>' +
      '<span class="ib-meta">' + h(i.from) + ' · created ' + stWhen(i.created) + ' · <b>Delivered ' + (DB.stDate(i.delivered) === DB.stDate(i.created) ? stTime(i.delivered) : stWhen(i.delivered)) + '</b>' + (i.late ? ' (after the day\'s last batch)' : '') + (i.expires && i.pinned ? ' · pinned until ' + DB.fmtShort(i.expires) : '') + (isMuted ? ' · ' + ic('bell', 11) + ' muted' : '') + '</span></span>' +
      (read ? '' : '<span class="ib-dot" aria-label="Unread"></span>') + '</button>';
  };
  let groups = '', lastDay = '';
  list.forEach(function (i) {
    const d = DB.stDate(i.delivered);
    if (d !== lastDay) { groups += '<div class="ib-day">' + (d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : DB.fmtShort(d)) + '</div>'; lastDay = d; }
    groups += row(i);
  });
  const nextB = DB.batchesFor(today).filter(function (b) { return b > DB.nowMin(); })[0];
  return '<div class="page-h"><div><h1>Inbox</h1><p>' + (ME.role === 'parent' ? 'The same inbox ' + h(firstName(st.name)) + ' sees. ' : '') + unread + ' unread. Items stay here even if a notification was missed.</p></div><span class="sp"></span>' +
    '<button class="btn sm" data-act="ib-readall" ' + (unread ? '' : 'disabled') + '>' + ic('check', 14) + 'Mark all as read</button><button class="btn sm ghost" data-act="mute-open">' + ic('bell', 14) + 'Notification settings</button></div>' +
    '<div class="chips-row">' + FILTERS.map(function (f) { const n = f[0] === 'all' ? all.length : all.filter(function (i) { return i.cat === f[0] || (f[0] === 'other' && (i.cat === 'marks' || i.cat === 'timetable')); }).length; return '<button class="chip-btn ' + (UI.ibFilter === f[0] ? 'on' : '') + '" data-act="ib-filter" data-v="' + f[0] + '">' + f[1] + ' <span>' + n + '</span></button>'; }).join('') + '</div>' +
    '<div class="batch-bar">' + ic('clock', 15) + '<span>Absences are delivered at ' + DB.batchesFor(today).map(hm).join(', ') + (DB.batchesFor(today).length ? '' : 'no batch today (no classes)') + '. ' + (nextB !== undefined ? 'Next batch: <b>' + hm(nextB) + '</b>' + (pend.length ? ' · ' + pend.length + ' absence' + (pend.length > 1 ? 's' : '') + ' waiting' : '') + '.' : 'No more batches today.') + ' Announcements arrive at once.</span></div>' +
    (pinned.length ? '<div class="ib-day">' + ic('pin', 12) + ' Pinned</div>' + pinned.map(row).join('') : '') +
    (groups || '<div class="empty"><b>Nothing here</b>No items in this filter in the last 2 weeks.</div>');
}
function muteSheet() {
  const m = DB.muted(userKey());
  const perm = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
  const row = function (k, label, desc, locked) {
    return '<label class="set-row"><span><b>' + label + '</b><span class="small faint">' + desc + '</span></span>' + (locked ? '<span class="pill">Always on</span>' : '<input type="checkbox" class="switch" data-act="mute" data-k="' + k + '" ' + (m[k] ? '' : 'checked') + '>') + '</label>';
  };
  return sheetHead('Notification settings') +
    '<p class="small muted" style="margin-bottom:12px">Muting stops the phone notification only. Everything still arrives in the inbox, and nothing can be edited or deleted.</p>' +
    row('att', 'Attendance', 'Absences (in batches) and low-attendance warnings', true) +
    row('urgent', 'Urgent announcements', 'Shown in red, kept on top until opened', true) +
    row('ann', 'Announcements', 'From the Principal, HOD and teachers', true) +
    row('exams', 'Exams', 'Timetable, hall ticket and seat (priority)', true) +
    row('material', 'Study material', 'New notes and question banks') +
    row('assignments', 'Assignments', 'New assignments, due tomorrow (6 PM), due today (8 AM)') +
    '<div class="set-row"><span><b>Phone notifications</b><span class="small faint">' + (perm === 'granted' ? 'On for this device' : perm === 'denied' ? 'Blocked in this browser\'s settings' : perm === 'unsupported' ? 'Not supported in this browser' : 'Not turned on yet') + '</span></span>' + (perm === 'default' ? '<button class="btn sm pri" data-act="ask-notify">Turn on</button>' : perm === 'granted' ? '<button class="btn sm" data-act="test-notify">Test</button>' : '<button class="btn sm" data-act="walk-open" data-step="2">Help</button>') + '</div>';
}
function openInboxItem(id) {
  const st = meObj(), it = DB.inboxFor(st).filter(function (i) { return i.id === id; })[0];
  if (!it) return;
  DB.markRead(userKey(), [id]);
  if (it.ann && ME.role === 'student') DB.markSeen(it.ann, st.usn);
  const l = it.link || { tab: 'home' };
  go('#/' + ME.role + '/' + l.tab + (l.arg ? '/' + encodeURIComponent(l.arg).replace(/%2F/g, '/') : ''));
}
/* simulate push: when something is delivered (time passes in the demo, or someone posts), show a phone notification */
function pushTick() {
  if (!isLearner()) return;
  const st = meObj(), k = userKey(), m = DB.muted(k);
  const fresh = DB.inboxFor(st).filter(function (i) { return !DB.wasPushed(k, i.id); });
  if (!fresh.length) return;
  const first = !DB.wasPushed(k, '__init');
  DB.markPushed(k, fresh.map(function (i) { return i.id; }).concat(['__init']));
  if (first) return; // don't replay history on the first visit
  const show = fresh.filter(function (i) { return i.delivered >= addDays(DB.today(), -1) && !((i.cat === 'material' && m.material) || (i.cat === 'assignments' && m.assignments)); });
  show.slice(0, 3).forEach(function (i) {
    banner(i);
    notify(i.title, i.body + ' · Delivered ' + stTime(i.delivered), i.id);
  });
}
function banner(i) {
  const el = document.createElement('button'); el.className = 'push-banner' + (i.urgent ? ' urgent' : ''); el.dataset.act = 'ib-open'; el.dataset.id = i.id;
  el.innerHTML = '<span class="pb-app">' + logo(18) + ' PRESENT · now</span><b>' + h(i.title) + '</b><span>' + h(i.body) + '</span>';
  document.body.appendChild(el);
  setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 400); }, 5000);
}
function notify(title, body, tag) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const opts = { body: body, tag: tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: location.href.split('#')[0] + '#/' + (ME ? ME.role + '/inbox' : '') } };
  if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opts); }).catch(function () { try { new Notification(title, opts); } catch (e) { /* no-op */ } });
  else { try { new Notification(title, opts); } catch (e) { /* no-op */ } }
}
function syncBadge() {
  const n = unreadCount();
  try { if (navigator.setAppBadge) { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch (e) { /* no-op */ }
}

/* =================================================================
   SHEETS, MENU, CLOCK, CREDITS
   ================================================================= */
function sheetHead(t, sub) { return '<div class="row" style="margin-bottom:' + (sub ? 4 : 12) + 'px"><h2 style="font-size:20px">' + t + '</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' + (sub ? '<p class="small muted" style="margin-bottom:12px">' + sub + '</p>' : ''); }
function openSheet(html) {
  closeSheet();
  const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.dataset.act = 'close';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.innerHTML = html;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const f = sh.querySelector('button, input, textarea, select'); if (f) f.focus();
}
function closeSheet() { $$('.sheet, .sheet-bg').forEach(function (e) { e.remove(); }); }
function refreshSheet(html) { const s = $('.sheet'); if (s) s.innerHTML = html; else openSheet(html); }

function menuSheet() {
  const me = meObj();
  const item = function (act, icon, label, extra) { return '<button class="menu-item" data-act="' + act + '"' + (extra || '') + '>' + ic(icon, 18) + '<span>' + label + '</span></button>'; };
  return sheetHead(h(ME.role === 'parent' ? 'Parent of ' + me.name : me.name), isLearner() ? me.usn + ' · ' + secLabel(me.section) : ROLES[ME.role].name + (me.dept ? ' · ' + me.dept : '')) +
    '<a class="menu-item" href="#/' + ME.role + '/more">' + ic('grid', 18) + '<span>All sections</span></a>' +
    (hasInbox() ? '<a class="menu-item" href="#/' + ME.role + '/inbox">' + ic('bell', 18) + '<span>Inbox</span></a>' : '') +
    (isLearner() ? item('mute-open', 'settings', 'Notification settings') + item('account', 'lock', 'Account &amp; security') : '') +
    (ME.role === 'teacher' && me.mentorOf ? item('switch-role', 'users', 'Switch to mentor view', ' data-role="mentor"') : '') + (ME.role === 'mentor' ? item('switch-role', 'grid', 'Switch to teacher view', ' data-role="teacher"') : '') +
    item('walk-open', 'phone', 'Setup guide') + item('theme', isDark() ? 'sun' : 'moon', isDark() ? 'Light mode' : 'Dark mode') +
    (ME.role === 'student' ? '<a class="menu-item" href="tracker.html">' + ic('ext', 18) + '<span>Personal tracker</span></a>' : '') +
    item('credits', 'spark', 'Credits') + item('signout', 'out', 'Log out');
}
function accountSheet() {
  const st = meObj();
  const row = function (who) {
    const a = DB.account(st.usn, who), l = DB.lockState(st.usn, who);
    return '<div class="set-row"><span><b>' + (who === 'parent' ? 'Parent account' : 'Student account') + (ME.role === who ? ' (you)' : '') + '</b><span class="small faint">' + (a ? 'Set up ' + stWhen(a.at) + ' · ' + h(a.device) : 'Not set up yet') + (l.locked ? ' · locked' : '') + '</span></span>' + (a ? '<span class="pill ok">' + ic('check', 12) + 'Active</span>' : '<span class="pill">Not set up</span>') + '</div>';
  };
  return sheetHead('Account &amp; security', 'Students and parents each see when the other account was set up, and from which device.') + row('student') + row('parent') +
    '<div class="note-card" style="margin-top:12px">' + ic('shield', 15) + '<span>If you didn\'t set up one of these, or forgot your PIN, ask the college office to reset it. PINs can\'t be reset from the app.</span></div>';
}
function clockSheet() {
  const m = DB.nowMin();
  return sheetHead('Demo clock', 'Move the time of day to see the timeline, attendance batches (10:25, 1:15, end of day) and notifications change. The date stays ' + fmtDate(DB.today(), true) + '.') +
    '<div class="bigval" id="clk-v">' + hm(m) + '</div><input class="slider" type="range" min="480" max="1260" step="5" value="' + Math.min(1260, Math.max(480, m)) + '" data-act="clk">' +
    '<div class="clk-marks">' + DB.batchesFor(DB.today()).map(function (b) { return '<button class="chip-btn" data-act="clk-set" data-m="' + (b + 1) + '">' + ic('bell', 12) + hm(b) + '</button>'; }).join('') + '</div>' +
    '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="clk-real">Use real time</button><span class="sp"></span><button class="btn pri sm" data-act="close">Done</button></div>';
}
function credits() {
  const c = CREDITS;
  const el = document.createElement('div'); el.className = 'credits'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Credits');
  el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="ctl"><button data-act="cr-replay">Replay</button><button data-act="cr-close">Close</button></div>' +
    '<div class="roll"><div class="blk" style="margin-bottom:90px">' + logo(72) + '<h2>Present</h2><div class="sub">' + h(c.tagline) + '</div></div>' +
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
  const ctx = cv.getContext('2d'); let W, H; const stars = [];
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
function activityList(log) {
  if (!log.length) return '<section class="card"><div class="empty"><b>Nothing yet</b>Actions taken in the demo show up here.</div></section>';
  return '<section class="card"><div class="sess-list">' + log.slice(0, 80).map(function (a) { return '<div class="sess" style="grid-template-columns:auto 1fr"><span class="avatar" style="width:30px;height:30px;font-size:11px">' + h(initials(a.who)) + '</span><span>' + h(a.what) + '<div class="small faint">' + h(a.who) + ' · ' + stWhen(a.at) + '</div></span></div>'; }).join('') + '</div></section>';
}
