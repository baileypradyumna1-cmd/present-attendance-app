'use strict';
/* =====================================================================
   Present portal: demo data + data layer.
   Everything here is made-up sample data, generated the same way every
   time from a fixed seed. Changes made in the demo (attendance taken,
   marks entered, timetables approved, students imported) are kept in
   this browser's localStorage only.

   Later, the functions in the returned `DB` object are the ones that get
   swapped for real database calls (for example Supabase). The screens
   only talk to DB, so they do not need to change.
   Depends on src/core.js (calendar, timetable, attendance maths).
   ===================================================================== */
const DB = (function () {
  const LS = 'present.portal.v1';
  const THRESHOLD = 85;

  /* ---------- deterministic randomness ---------- */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function pick(arr, key) { return arr[Math.floor(hash(key) * arr.length)]; }

  /* ---------- people (all fictional) ---------- */
  const FIRST = ['Aarav', 'Ananya', 'Rohan', 'Diya', 'Karthik', 'Meera', 'Vihaan', 'Ishita', 'Aditya', 'Sneha', 'Nikhil', 'Pooja', 'Arjun', 'Kavya', 'Rahul', 'Tanvi', 'Siddharth', 'Neha', 'Varun', 'Riya', 'Pranav', 'Shreya', 'Manoj', 'Divya', 'Harsha', 'Lakshmi', 'Yash', 'Anika', 'Tejas', 'Bhavana', 'Suraj', 'Nandini', 'Akash', 'Prerana', 'Kiran', 'Sahana', 'Gautam', 'Aishwarya', 'Rakesh', 'Deepika', 'Mohit', 'Sanjana', 'Abhay', 'Chaitra', 'Dhruv', 'Spoorthi', 'Naveen', 'Keerthi'];
  const LAST = ['Rao', 'Sharma', 'Hegde', 'Iyer', 'Patil', 'Reddy', 'Nair', 'Kulkarni', 'Shetty', 'Gowda', 'Joshi', 'Menon', 'Bhat', 'Desai', 'Kamath', 'Pai', 'Naik', 'Murthy', 'Prasad', 'Shenoy', 'Acharya', 'Kumar', 'Verma', 'Gupta'];

  const DEPT = { id: 'AIML', name: 'Artificial Intelligence & Machine Learning', sem: 1 };
  const SECTIONS = ['A', 'B', 'C'];
  const PER_SECTION = 48;

  const SUBJECTS = DEFAULT_SUBJECTS.map(function (s) { return { id: s.id, short: s.short, code: s.code, name: s.name, credits: s.credits, color: s.color }; });
  const SUBJ = {}; SUBJECTS.forEach(function (s) { SUBJ[s.id] = s; });

  const TEACHER_NAMES = ['Dr. Kavitha Rao', 'Mrs. Lavanya Hegde', 'Mr. Vivek Shenoy', 'Mr. Prakash Gowda', 'Dr. Srinivas Bhat', 'Mrs. Rekha Menon', 'Mrs. Sunitha Pai', 'Mr. Arvind Kamath'];
  const STAFF = [];
  SUBJECTS.forEach(function (s, i) { STAFF.push({ id: 'T' + (101 + i), name: TEACHER_NAMES[i], role: 'teacher', subjects: [s.id], email: s.id + '.teacher@present.demo', password: 'Teacher@123' }); });
  /* DEMO sign-in details only. A real system checks passwords on a server and
     never ships them inside the web page, like these are. */
  const MENTORS = [
    { id: 'M201', name: 'Mrs. Lavanya Hegde', role: 'mentor', section: 'A', from: 0, to: 16, email: 'mentor1@present.demo', password: 'Mentor@123' },
    { id: 'M202', name: 'Mr. Vivek Shenoy', role: 'mentor', section: 'A', from: 16, to: 32, email: 'mentor2@present.demo', password: 'Mentor@123' },
    { id: 'M203', name: 'Dr. Srinivas Bhat', role: 'mentor', section: 'B', from: 0, to: 16, email: 'mentor3@present.demo', password: 'Mentor@123' }
  ];
  MENTORS.forEach(function (m) { STAFF.push(m); });
  STAFF.push({ id: 'H301', name: 'Dr. Meenakshi Iyer', role: 'hod', dept: 'AIML', email: 'hod@present.demo', password: 'Hod@123' });
  STAFF.push({ id: 'P401', name: 'Dr. Ramesh Kulkarni', role: 'principal', email: 'principal@present.demo', password: 'Principal@123' });
  function login(email, password) {
    email = String(email || '').trim().toLowerCase();
    for (let i = 0; i < STAFF.length; i++) if (STAFF[i].email && STAFF[i].email === email && STAFF[i].password === password) return STAFF[i];
    return null;
  }

  function makeStudents() {
    const out = [];
    SECTIONS.forEach(function (sec, si) {
      for (let i = 0; i < PER_SECTION; i++) {
        const n = si * PER_SECTION + i + 1;
        const usn = '4PR26AI' + ('00' + n).slice(-3);
        const r = hash(usn + 'risk');
        // most students attend well; about 1 in 6 is struggling
        const base = r < 0.16 ? 0.66 + hash(usn + 'b') * 0.15 : 0.89 + hash(usn + 'b') * 0.1;
        out.push({
          usn: usn, roll: i + 1, section: sec, batch: i < PER_SECTION / 2 ? 'K1' : 'K2',
          name: pick(FIRST, usn + 'f') + ' ' + pick(LAST, usn + 'l'),
          base: base, skill: 0.55 + hash(usn + 'skill') * 0.42
        });
      }
    });
    return out;
  }
  const GEN_STUDENTS = makeStudents();

  /* ---------- local store (stands in for the database) ---------- */
  function blank() { return { v: 1, sessions: {}, marks: {}, notes: {}, timetables: [], imported: [], audit: [] }; }
  let store = blank();
  try { const raw = JSON.parse(localStorage.getItem(LS) || 'null'); if (raw && raw.v === 1) store = Object.assign(blank(), raw); } catch (e) { /* private mode */ }
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) { /* ignore */ } bust(); }
  function log(who, what) { store.audit.unshift({ at: new Date().toISOString(), who: who, what: what }); store.audit = store.audit.slice(0, 200); }

  function students() {
    if (!store.imported.length) return GEN_STUDENTS;
    const have = {}; GEN_STUDENTS.forEach(function (s) { have[s.usn] = 1; });
    return GEN_STUDENTS.concat(store.imported.filter(function (s) { return !have[s.usn]; }));
  }
  function student(usn) { const all = students(); for (let i = 0; i < all.length; i++) if (all[i].usn === usn) return all[i]; return null; }
  function sectionStudents(sec) { return students().filter(function (s) { return s.section === sec; }); }

  /* ---------- clock ---------- */
  let clockMin = null; // demo override for time of day
  function realToday() { return keyOf(new Date()); }
  function today() { const t = realToday(); return t >= RANGE_START && t <= RANGE_END ? t : '2026-11-30'; }
  function nowMin() { if (clockMin !== null) return clockMin; const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function setClock(m) { clockMin = m; }

  /* ---------- timetable ---------- */
  function parseT(s) { const p = s.trim().split(':'); let h = +p[0]; if (h < 8) h += 12; return h * 60 + (+p[1]); }
  const PERIODS = DEFAULT_PERIODS.map(function (p) { const t = p.time.split('-'); return { id: p.id, label: p.label, time: p.time, brk: p.brk, start: parseT(t[0]), end: parseT(t[1]) }; });
  const ROT = { A: 0, B: 2, C: 4 }; // each section's periods are rotated so teachers are not in three rooms at once
  function baseTT(sec) {
    const out = {};
    for (let d = 0; d < 5; d++) {
      out[d] = {};
      for (let i = 0; i < 6; i++) out[d][PERIODS[(i + (ROT[sec] || 0)) % 6].id] = DEFAULT_TT[d][PERIODS[i].id];
      out[d].p7 = DEFAULT_TT[d].p7;
    }
    return out;
  }
  function ttFor(sec, date) {
    let tt = baseTT(sec);
    store.timetables.forEach(function (t) { if (t.section === sec && t.status === 'approved' && t.from <= date) tt = t.grid; });
    return tt;
  }
  function dayInfo(date) {
    const b = getBase(date);
    return { type: b.type, label: b.label || TYPES[b.type].label, kind: TYPES[b.type].kind, tt: b.tt };
  }
  /* classes on a date for a section: [{pid, period, subjects: {K1: id, K2: id} or {all: id}}] */
  const _dayCache = {};
  function classesOn(sec, date) {
    const ck = sec + date + store.timetables.length;
    if (_dayCache[ck]) return _dayCache[ck];
    const info = dayInfo(date), out = [];
    if (info.kind === 'class' && info.tt !== null && info.tt !== undefined && info.tt < 5) {
      const row = ttFor(sec, date)[info.tt] || {};
      PERIODS.forEach(function (p) {
        const sl = row[p.id];
        if (!sl) return;
        if (sl.k === 's' && SUBJ[sl.s]) out.push({ pid: p.id, period: p, split: false, subj: sl.s });
        else if (sl.k === 'b') out.push({ pid: p.id, period: p, split: true, map: sl.m });
        else if (sl.k === 'n') out.push({ pid: p.id, period: p, free: sl.l });
      });
    }
    return (_dayCache[ck] = out);
  }
  function subjectFor(c, st) { return c.free ? null : (c.split ? c.map[st.batch] : c.subj); }

  /* ---------- attendance ---------- */
  function sessKey(sec, date, pid, subj) { return sec + '|' + date + '|' + pid + '|' + subj; }
  /* true/false = present/absent, null = not marked yet */
  function presentAt(st, date, c, subj) {
    const s = store.sessions[sessKey(st.section, date, c.pid, subj)];
    if (s) return s.absent.indexOf(st.usn) < 0;
    if (date >= today()) return null;
    if (st.imported) return null;
    // generated history: a student's own habit, a little worse on Mondays and in the afternoon
    let p = st.base;
    if (wd(date) === 0) p -= 0.03;
    if (c.period.start >= 13 * 60) p -= 0.02;
    if (hash(st.usn + date + 'off') < 0.03) p -= 0.5; // the odd day off
    return hash(st.usn + '|' + date + '|' + c.pid) < p;
  }
  const _tCache = {};
  function bust() { Object.keys(_tCache).forEach(function (k) { delete _tCache[k]; }); Object.keys(_dayCache).forEach(function (k) { delete _dayCache[k]; }); }
  /* per-subject held/attended up to and including `upto`, and remaining classes after it */
  function tallyStudent(st, upto) {
    upto = upto || today();
    const ck = st.usn + upto;
    if (_tCache[ck]) return _tCache[ck];
    const per = {}; SUBJECTS.forEach(function (s) { per[s.id] = { held: 0, att: 0, rem: 0, pending: 0 }; });
    const days = {}; // date -> {held, att}
    const weeks = [];
    for (let d = RANGE_START; d <= RANGE_END; d = addDays(d, 1)) {
      const cls = classesOn(st.section, d);
      if (!cls.length) continue;
      let h = 0, a = 0;
      cls.forEach(function (c) {
        const sid = subjectFor(c, st); if (!sid) return;
        if (d > upto) { per[sid].rem++; return; }
        const pr = presentAt(st, d, c, sid);
        if (pr === null) { per[sid].pending++; if (d === upto) per[sid].rem++; return; }
        per[sid].held++; h++; if (pr) { per[sid].att++; a++; }
      });
      if (h) {
        days[d] = { held: h, att: a };
        const wk = Math.floor((dateOf(d) - dateOf(RANGE_START)) / 6048e5);
        if (!weeks[wk]) weeks[wk] = { held: 0, att: 0 };
        weeks[wk].held += h; weeks[wk].att += a;
      }
    }
    let H = 0, A = 0, R = 0;
    Object.keys(per).forEach(function (k) { H += per[k].held; A += per[k].att; R += per[k].rem; });
    const res = { per: per, held: H, att: A, rem: R, pct: H ? A / H * 100 : null, days: days, weeks: weeks.filter(Boolean).map(function (w) { return w.att / w.held * 100; }) };
    return (_tCache[ck] = res);
  }
  /* how many of the remaining classes can be missed and still finish at the threshold */
  function budget(att, held, rem, t) {
    const f = (t || THRESHOLD) / 100;
    return Math.floor(att + rem - f * (held + rem) + 1e-9);
  }

  function sessionsForTeacher(tid, date) {
    const t = staff(tid); if (!t) return [];
    const out = [];
    SECTIONS.forEach(function (sec) {
      classesOn(sec, date).forEach(function (c) {
        if (c.free) return;
        const subs = c.split ? [c.map.K1, c.map.K2] : [c.subj];
        subs.forEach(function (sid, i) {
          if (t.subjects.indexOf(sid) < 0) return;
          const batch = c.split ? (i === 0 ? 'K1' : 'K2') : null;
          const k = sessKey(sec, date, c.pid, sid);
          out.push({ key: k, section: sec, date: date, pid: c.pid, period: c.period, subj: sid, batch: batch, done: !!store.sessions[k] || date < today() });
        });
      });
    });
    return out.sort(function (a, b) { return a.period.start - b.period.start; });
  }
  function roster(sess) {
    return sectionStudents(sess.section).filter(function (s) { return !sess.batch || s.batch === sess.batch; });
  }
  function getSession(key) { return store.sessions[key] || null; }
  function saveSession(sess, absent, who) {
    store.sessions[sess.key] = { absent: absent, by: who, at: new Date().toISOString() };
    log(who, 'Took attendance: ' + SUBJ[sess.subj].short + ' ' + sess.section + (sess.batch ? ' (' + sess.batch + ')' : '') + ', period ' + sess.period.label + ', ' + absent.length + ' absent');
    save();
  }

  /* ---------- marks (IA tests /25, assignment /10, project /15, external /100) ---------- */
  function marksOf(st, sid) {
    const own = (store.marks[st.usn] || {})[sid];
    const g = {};
    if (!st.imported) {
      const k = st.usn + sid, sk = st.skill;
      const t = function (n) { return Math.max(6, Math.min(25, Math.round((sk * 25 + (hash(k + n) - 0.5) * 8) * 2) / 2)); };
      g.ia1 = t('ia1'); g.ia2 = t('ia2');
      g.asg = Math.max(4, Math.min(10, Math.round(sk * 10 + (hash(k + 'a') - 0.5) * 3)));
    }
    return Object.assign(g, own || {});
  }
  function saveMarks(sid, sec, field, values, who) {
    Object.keys(values).forEach(function (usn) {
      if (!store.marks[usn]) store.marks[usn] = {};
      if (!store.marks[usn][sid]) store.marks[usn][sid] = {};
      const v = values[usn];
      if (v === '' || v === null) delete store.marks[usn][sid][field]; else store.marks[usn][sid][field] = v;
    });
    log(who, 'Published ' + field.toUpperCase() + ' marks: ' + SUBJ[sid].short + ' section ' + sec);
    save();
  }

  /* ---------- mentor notes ---------- */
  function notes(usn) { return store.notes[usn] || []; }
  function addNote(usn, text, who) { if (!store.notes[usn]) store.notes[usn] = []; store.notes[usn].unshift({ at: new Date().toISOString(), by: who, text: text }); save(); }

  /* ---------- timetables (upload -> preview -> approve) ---------- */
  function timetables() { return store.timetables; }
  function submitTimetable(sec, grid, from, who) {
    store.timetables.push({ id: 'tt' + Date.now(), section: sec, grid: grid, from: from, status: 'pending', by: who, at: new Date().toISOString() });
    log(who, 'Submitted a new timetable for section ' + sec + ' (from ' + from + ')');
    save();
  }
  function decideTimetable(id, ok, who) {
    store.timetables.forEach(function (t) { if (t.id === id) { t.status = ok ? 'approved' : 'rejected'; t.decidedBy = who; } });
    log(who, (ok ? 'Approved' : 'Sent back') + ' a timetable');
    save();
  }

  /* ---------- student import (from a CSV saved out of Excel) ---------- */
  function importStudents(rows, who) {
    rows.forEach(function (r) { r.imported = true; r.base = 1; r.skill = 0.7; });
    const by = {}; store.imported.forEach(function (s) { by[s.usn] = s; });
    rows.forEach(function (r) { by[r.usn] = r; });
    store.imported = Object.keys(by).map(function (k) { return by[k]; });
    log(who, 'Imported ' + rows.length + ' student records');
    save();
  }

  /* ---------- college-wide figures for the Principal (other departments are illustrative) ---------- */
  const DEPTS = [
    { id: 'AIML', name: 'AI & ML' }, { id: 'CSE', name: 'Computer Science' }, { id: 'ISE', name: 'Information Science' },
    { id: 'ECE', name: 'Electronics & Comm.' }, { id: 'EEE', name: 'Electrical' }, { id: 'ME', name: 'Mechanical' }, { id: 'CV', name: 'Civil' }
  ];
  function deptGrid() {
    return DEPTS.map(function (d) {
      return { dept: d, sems: [1, 3, 5, 7].map(function (sem) {
        if (d.id === 'AIML' && sem === 1) {
          const a = sectionSummary(null);
          return { sem: sem, pct: a.pct, below: a.below, n: a.n, live: true };
        }
        const r = hash(d.id + sem);
        const n = 120 + Math.floor(hash(d.id + sem + 'n') * 120);
        const pct = 74 + r * 20;
        return { sem: sem, pct: pct, below: Math.round(n * Math.max(0.03, (92 - pct) / 40)), n: n, live: false };
      }) };
    });
  }
  /* section (or whole dept when sec is null) summary */
  function sectionSummary(sec, sid) {
    const list = sec ? sectionStudents(sec) : students().filter(function (s) { return SECTIONS.indexOf(s.section) >= 0; });
    let H = 0, A = 0, below = 0, n = 0;
    list.forEach(function (st) {
      const t = tallyStudent(st);
      const h = sid ? t.per[sid].held : t.held, a = sid ? t.per[sid].att : t.att;
      if (!h) return;
      n++; H += h; A += a; if (a / h * 100 < THRESHOLD) below++;
    });
    return { pct: H ? A / H * 100 : null, below: below, n: n };
  }

  function staff(id) { for (let i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i]; return null; }
  function audit() { return store.audit; }
  function reset() { store = blank(); save(); }

  return {
    THRESHOLD: THRESHOLD, DEPT: DEPT, SECTIONS: SECTIONS, SUBJECTS: SUBJECTS, SUBJ: SUBJ, PERIODS: PERIODS, STAFF: STAFF, MENTORS: MENTORS, DEPTS: DEPTS,
    hash: hash, students: students, student: student, sectionStudents: sectionStudents, staff: staff,
    today: today, nowMin: nowMin, setClock: setClock, dayInfo: dayInfo, classesOn: classesOn, subjectFor: subjectFor, ttFor: ttFor, baseTT: baseTT,
    presentAt: presentAt, tallyStudent: tallyStudent, budget: budget,
    sessionsForTeacher: sessionsForTeacher, roster: roster, getSession: getSession, saveSession: saveSession,
    marksOf: marksOf, saveMarks: saveMarks, notes: notes, addNote: addNote,
    timetables: timetables, submitTimetable: submitTimetable, decideTimetable: decideTimetable,
    login: login, importStudents: importStudents, deptGrid: deptGrid, sectionSummary: sectionSummary, audit: audit, reset: reset
  };
})();
