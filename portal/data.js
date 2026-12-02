'use strict';
/* =====================================================================
   Present demo: sample college + data layer.

   Everything here is made-up sample data for "Demo Institute of
   Technology", generated the same way every time from fixed seeds.
   Changes made during a demo (attendance, uploads, announcements, PINs,
   break times...) are kept in this browser's localStorage only, so every
   role open in this browser sees them at once.

   The screens only talk to the `DB` object returned here. Going live
   means replacing these functions with calls to a real database
   (for example Supabase); the screens do not need to change.

   Uses from src/core.js: getBase, TYPES, addDays, wd, keyOf, dateOf,
   RANGE_START, RANGE_END, canSkip, needToReach.
   ===================================================================== */
const DB = (function () {
  const LS = 'present.demo.v2';
  const MIN = 85; // minimum attendance % in every subject (decided by the college)
  const COLLEGE = { name: 'Demo Institute of Technology', short: 'DIT', code: '4DT' };
  const DEMO_PIN = '1234';

  /* ---------- deterministic randomness + small helpers ---------- */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function pick(arr, key) { return arr[Math.floor(hash(key) * arr.length)]; }
  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  function hhmm(m) { return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  function toMin(s) { const p = String(s).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function stamp(d, m) { return d + 'T' + hhmm(m); }
  function stDate(s) { return s.slice(0, 10); }
  function stMin(s) { return toMin(s.slice(11, 16)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- clock (the demo clock can move the time of day) ---------- */
  let clockMin = null;
  function today() { const t = keyOf(new Date()); return t >= RANGE_START && t <= RANGE_END ? t : '2026-12-01'; }
  function nowMin() { if (clockMin !== null) return clockMin; const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function now() { return stamp(today(), nowMin()); }
  function setClock(m) { clockMin = m; bust(); }
  const HIST_START = (function () { const s = addDays(today(), -56); return s > RANGE_START ? s : RANGE_START; })(); // 8 weeks of history
  const INBOX_START = addDays(today(), -14);

  /* ---------- the day: periods and breaks ---------- */
  const PERIODS = [
    { id: 'p1', label: '1', start: 510, end: 560 },
    { id: 'p2', label: '2', start: 560, end: 610, brk: 'Break 10:10 – 10:25' },
    { id: 'p3', label: '3', start: 625, end: 680 },
    { id: 'p4', label: '4', start: 680, end: 735, brk: 'Lunch 12:15 – 1:15' },
    { id: 'p5', label: '5', start: 795, end: 845 },
    { id: 'p6', label: '6', start: 845, end: 900 },
    { id: 'p7', label: '7', start: 900, end: 955 }
  ];
  const PER = {}; PERIODS.forEach(function (p) { PER[p.id] = p; });
  const DAY_LEN = { 0: 7, 1: 7, 2: 7, 3: 7, 4: 6, 5: 4 }; // Friday ends at 3:00, Saturday at 12:15
  const DEFAULT_BATCHES = { 0: [625, 795, 960], 1: [625, 795, 960], 2: [625, 795, 960], 3: [625, 795, 960], 4: [625, 795, 900], 5: [625, 795] };

  /* ---------- the college ---------- */
  const DEPTS = [
    { id: 'CSE', name: 'Computer Science & Engineering', short: 'CSE', usn: 'CS' },
    { id: 'ECE', name: 'Electronics & Communication', short: 'ECE', usn: 'EC' }
  ];
  const SEMS = [3, 5];
  const SUBJ_DEF = {
    'CSE-3': [['MATHS', 'Engineering Mathematics III', 3], ['DS', 'Data Structures', 4], ['DLD', 'Digital Logic Design', 3], ['OOP', 'Object-Oriented Programming', 3], ['COA', 'Computer Organisation & Architecture', 3], ['DSL', 'Data Structures Lab', 1, 'lab']],
    'CSE-5': [['DBMS', 'Database Management Systems', 4], ['CN', 'Computer Networks', 4], ['OS', 'Operating Systems', 4], ['SE', 'Software Engineering', 3], ['AI', 'Artificial Intelligence', 3], ['DBL', 'DBMS Lab', 1, 'lab']],
    'ECE-3': [['MATHS', 'Engineering Mathematics III', 3], ['NA', 'Network Analysis', 4], ['ADE', 'Analog & Digital Electronics', 4], ['SS', 'Signals & Systems', 3], ['EMI', 'Electronic Measurements', 3], ['ADL', 'Electronics Lab', 1, 'lab']],
    'ECE-5': [['DSP', 'Digital Signal Processing', 4], ['COM', 'Communication Systems', 4], ['MC', 'Microcontrollers', 4], ['VLSI', 'VLSI Design', 3], ['CS', 'Control Systems', 3], ['MCL', 'Microcontroller Lab', 1, 'lab']]
  };
  const SUBJECTS = [], SUBJ = {};
  let colorN = {};
  DEPTS.forEach(function (d) {
    SEMS.forEach(function (sem) {
      const k = d.id + '-' + sem; colorN[k] = 0;
      SUBJ_DEF[k].forEach(function (r) {
        const s = { id: (d.id + sem + r[0]).toLowerCase(), short: r[0], name: r[1], credits: r[2], lab: r[3] === 'lab', dept: d.id, sem: sem, color: colorN[k]++, code: '2' + (sem === 3 ? 4 : 3) + d.usn + r[0].slice(0, 3) + sem + colorN[k] };
        SUBJECTS.push(s); SUBJ[s.id] = s;
      });
    });
  });
  const SECTIONS = [];
  DEPTS.forEach(function (d) { SEMS.forEach(function (sem) { ['A', 'B'].forEach(function (x) { SECTIONS.push({ id: d.id + '-' + sem + x, dept: d.id, sem: sem, letter: x, label: d.short + ' ' + sem + x }); }); }); });
  const SEC = {}; SECTIONS.forEach(function (s) { SEC[s.id] = s; });
  function sectionSubjects(secId) { const s = SEC[secId]; return s ? SUBJECTS.filter(function (x) { return x.dept === s.dept && x.sem === s.sem; }) : []; }

  /* ---------- staff (all fictional). DEMO sign-in details only: a real system
     checks passwords on a server and never ships them inside the page. ---------- */
  const STAFF = [
    { id: 'P001', role: 'principal', name: 'Dr. Ramesh Kulkarni', email: 'principal@dit.demo', password: 'Principal@123' },
    { id: 'A001', role: 'admin', name: 'Mr. Ganesh Naik', title: 'College office admin', email: 'admin@dit.demo', password: 'Admin@123' },
    { id: 'C001', role: 'accounts', name: 'Mrs. Shobha Rao', title: 'Accounts office', email: 'accounts@dit.demo', password: 'Accounts@123' },
    { id: 'H001', role: 'hod', dept: 'CSE', name: 'Dr. Anitha Rao', email: 'hod.cse@dit.demo', password: 'Hod@123' },
    { id: 'H002', role: 'hod', dept: 'ECE', name: 'Dr. Suresh Hegde', email: 'hod.ece@dit.demo', password: 'Hod@123' },
    { id: 'T001', role: 'teacher', dept: 'CSE', name: 'Mrs. Kavya Shetty', classOf: 'CSE-3A', email: 'kavya.shetty@dit.demo', password: 'Teacher@123' },
    { id: 'T002', role: 'teacher', dept: 'CSE', name: 'Mr. Rohit Pai', classOf: 'CSE-3B', email: 'rohit.pai@dit.demo', password: 'Teacher@123' },
    { id: 'T003', role: 'teacher', dept: 'CSE', name: 'Dr. Neha Kulkarni', classOf: 'CSE-5A', email: 'neha.kulkarni@dit.demo', password: 'Teacher@123' },
    { id: 'T004', role: 'teacher', dept: 'CSE', name: 'Mr. Arjun Bhat', classOf: 'CSE-5B', email: 'arjun.bhat@dit.demo', password: 'Teacher@123' },
    { id: 'T005', role: 'teacher', dept: 'ECE', name: 'Mrs. Deepa Menon', classOf: 'ECE-3A', email: 'deepa.menon@dit.demo', password: 'Teacher@123' },
    { id: 'T006', role: 'teacher', dept: 'ECE', name: 'Mr. Vinay Gowda', classOf: 'ECE-3B', email: 'vinay.gowda@dit.demo', password: 'Teacher@123' },
    { id: 'T007', role: 'teacher', dept: 'ECE', name: 'Dr. Shruti Joshi', classOf: 'ECE-5A', email: 'shruti.joshi@dit.demo', password: 'Teacher@123' },
    { id: 'T008', role: 'teacher', dept: 'ECE', name: 'Mr. Kiran Acharya', classOf: 'ECE-5B', email: 'kiran.acharya@dit.demo', password: 'Teacher@123' }
  ];
  const STF = {}; STAFF.forEach(function (s) { STF[s.id] = s; });
  /* who teaches each subject by default (both sections) */
  const DEFAULT_TEACHER = {};
  DEPTS.forEach(function (d) {
    const people = STAFF.filter(function (s) { return s.dept === d.id && (s.role === 'teacher' || s.role === 'hod'); });
    SUBJECTS.filter(function (s) { return s.dept === d.id; }).forEach(function (s, i) { DEFAULT_TEACHER[s.id] = people[i % people.length].id; });
  });

  /* ---------- timetables: one per section, built so no teacher is in two rooms at once ---------- */
  function buildTimetables() {
    const out = {}, busy = {};
    SECTIONS.forEach(function (sec) {
      const grid = {}; for (let d = 0; d < 5; d++) grid[d] = {};
      const subs = sectionSubjects(sec.id);
      const units = [];
      subs.forEach(function (s) { if (s.lab) { units.push({ s: s, lab: true }); units.push({ s: s, lab: true }); } });
      subs.forEach(function (s) { if (!s.lab) for (let i = 0; i <= s.credits; i++) units.push({ s: s, i: i }); });
      units.forEach(function (u, ui) {
        const tid = DEFAULT_TEACHER[u.s.id];
        const cands = [];
        for (let d = 0; d < 5; d++) {
          if (u.lab) [['p3', 'p4'], ['p5', 'p6'], ['p1', 'p2']].forEach(function (pair) { cands.push({ d: d, ps: pair }); });
          else for (let i = 0; i < DAY_LEN[d]; i++) cands.push({ d: d, ps: [PERIODS[i].id] });
        }
        cands.sort(function (a, b) { return hash(sec.id + u.s.id + ui + a.d + a.ps[0]) - hash(sec.id + u.s.id + ui + b.d + b.ps[0]); });
        const ok = function (c, strict) {
          if (c.ps.some(function (p) { return grid[c.d][p] || busy[tid + c.d + p] || PERIODS.findIndex(function (x) { return x.id === p; }) >= DAY_LEN[c.d]; })) return false;
          if (strict) for (const p in grid[c.d]) if (grid[c.d][p] === u.s.id) return false;
          return true;
        };
        const c = cands.filter(function (c) { return ok(c, true); })[0] || cands.filter(function (c) { return ok(c, false); })[0];
        if (!c) return;
        c.ps.forEach(function (p) { grid[c.d][p] = u.s.id; busy[tid + c.d + p] = 1; });
      });
      // a library hour on two days, so free periods have a purpose
      [1, 3].forEach(function (d) { const free = PERIODS.slice(0, DAY_LEN[d]).filter(function (p) { return !grid[d][p.id]; }).pop(); if (free) grid[d][free.id] = 'LIB'; });
      out[sec.id] = grid;
    });
    return out;
  }
  const BASE_TT = buildTimetables();

  /* ---------- students (all fictional) ---------- */
  const FIRST = ['Aarav', 'Ananya', 'Rohan', 'Diya', 'Karthik', 'Meera', 'Vihaan', 'Ishita', 'Aditya', 'Sneha', 'Nikhil', 'Pooja', 'Arjun', 'Kavya', 'Rahul', 'Tanvi', 'Siddharth', 'Neha', 'Varun', 'Riya', 'Pranav', 'Shreya', 'Manoj', 'Divya', 'Harsha', 'Lakshmi', 'Yash', 'Anika', 'Tejas', 'Bhavana', 'Suraj', 'Nandini', 'Akash', 'Prerana', 'Kiran', 'Sahana', 'Gautam', 'Aishwarya', 'Rakesh', 'Deepika', 'Mohit', 'Sanjana', 'Abhay', 'Chaitra', 'Dhruv', 'Spoorthi', 'Naveen', 'Keerthi', 'Ritika', 'Samarth', 'Vaishnavi', 'Pavan'];
  const LAST = ['Rao', 'Sharma', 'Hegde', 'Iyer', 'Patil', 'Reddy', 'Nair', 'Kulkarni', 'Shetty', 'Gowda', 'Joshi', 'Menon', 'Bhat', 'Desai', 'Kamath', 'Pai', 'Naik', 'Murthy', 'Prasad', 'Shenoy', 'Acharya', 'Kumar', 'Verma', 'Gupta'];
  const PER_SECTION = 30;
  const GEN = [];
  SECTIONS.forEach(function (sec) {
    const dept = DEPTS.filter(function (d) { return d.id === sec.dept; })[0];
    const yr = sec.sem === 3 ? 25 : 24, off = sec.letter === 'A' ? 0 : PER_SECTION;
    for (let i = 0; i < PER_SECTION; i++) {
      const usn = COLLEGE.code + yr + dept.usn + ('00' + (off + i + 1)).slice(-3);
      const r = hash(usn + 'risk');
      // most students attend well; about 1 in 5 hovers near or below the 75% line
      const base = r < 0.22 ? 0.74 + hash(usn + 'b') * 0.12 : 0.875 + hash(usn + 'b') * 0.115;
      GEN.push({ usn: usn, roll: i + 1, section: sec.id, dept: sec.dept, sem: sec.sem, name: pick(FIRST, usn + 'f') + ' ' + pick(LAST, usn + 'l'), base: base, skill: 0.5 + hash(usn + 'skill') * 0.47 });
    }
  });

  /* ---------- mentors: each teacher looks after two groups of 15 students in their department ---------- */
  DEPTS.forEach(function (d) {
    const ts = STAFF.filter(function (s) { return s.dept === d.id && s.role === 'teacher'; });
    const secs = SECTIONS.filter(function (s) { return s.dept === d.id; });
    // never their own class, so a flag always reaches someone else
    ts.forEach(function (t, i) { t.mentorOf = [{ section: secs[(i + 1) % secs.length].id, from: 16, to: 30 }, { section: secs[(i + 2) % secs.length].id, from: 1, to: 15 }]; });
  });
  function inGroup(st, g) { return g.section === st.section && st.roll >= g.from && st.roll <= g.to; }
  function genMentees(tid) { const t = STF[tid]; return t && t.mentorOf ? GEN.filter(function (st) { return t.mentorOf.some(function (g) { return inGroup(st, g); }); }) : []; }
  function classTeacherOf(sec) { return STAFF.filter(function (s) { return s.classOf === sec; })[0] || null; }
  function hodOf(dept) { return STAFF.filter(function (s) { return s.role === 'hod' && s.dept === dept; })[0] || null; }
  /* a few starting notes and flags, so the mentor screens aren't empty */
  function seedMentor() {
    const notes = {}, flags = [];
    const worst = function (tid, sec) { return genMentees(tid).filter(function (st) { return !sec || st.section === sec; }).sort(function (a, b) { return a.base - b.base; }); };
    const k = worst('T001', 'CSE-3B'), n = worst('T003', 'CSE-5B'), e = worst('T005');
    const at = function (dd, m) { return stamp(addDays(today(), -dd), m); };
    if (k[0]) {
      notes[k[0].usn] = [{ id: 'sn1', at: at(9, 760), by: 'T001', text: 'Says the bus from home is often late for the 8:30 class. Suggested the earlier bus.' }, { id: 'sn2', at: at(2, 1150), by: 'T001', text: 'Missed three more mornings this week. Will flag to the class teacher.' }];
      flags.push({ id: 'sf1', usn: k[0].usn, by: 'T001', cat: 'attendance', level: 'urgent', text: 'Attendance keeps dropping, mostly first-period classes. Already spoke to the student twice. Please call the parents.', at: at(1, 970), status: 'open', updates: [] });
    }
    if (n[1]) {
      notes[n[1].usn] = [{ id: 'sn3', at: at(6, 845), by: 'T003', text: 'IA 2 scores dropped in DBMS and OS. Student says they found Module 3 hard.' }];
      flags.push({ id: 'sf2', usn: n[1].usn, by: 'T003', cat: 'marks', level: 'concern', text: 'Internal marks are slipping in DBMS and OS. Could the subject teachers suggest extra practice before IA 3?', at: at(5, 990), status: 'ack', updates: [{ at: at(4, 700), by: 'T004', text: 'Noted. I have asked for a Saturday doubt-clearing session for Module 3.', status: 'ack' }] });
    }
    if (e[2]) {
      notes[e[2].usn] = [{ id: 'sn4', at: at(12, 800), by: 'T005', text: 'Seemed stressed about family matters. Pointed them to the college counsellor.' }];
      flags.push({ id: 'sf3', usn: e[2].usn, by: 'T005', cat: 'wellbeing', level: 'concern', text: 'Student mentioned stress at home. Recommending a session with the counsellor.', at: at(11, 960), status: 'resolved', updates: [{ at: at(10, 660), by: 'H002', text: 'Counsellor has met the student. Following up next month.', status: 'resolved' }] });
    }
    return { notes: notes, flags: flags };
  }

  /* ---------- the store (stands in for the database) ---------- */
  function blank() {
    const seed = seedMentor(), req = seedRequests();
    return { v: 2, sessions: {}, marks: {}, markPubs: [], notes: {}, files: [], fileSeen: {}, offline: {}, anns: [], seen: {}, read: {}, pushed: {}, mute: {}, accounts: {}, locks: {}, teach: {}, batches: clone(DEFAULT_BATCHES), calendar: {}, calNews: [], timetables: [], imported: [], audit: [], walk: {}, mnotes: seed.notes, flags: seed.flags, pardons: [], quizzes: [], attempts: {}, fees: {}, feeUploads: [], examTT: {}, hall: {}, leaves: req.leaves, doubts: req.doubts, fbWindow: {}, fbResp: [], fbDone: {} };
  }
  let store = blank();
  let C = {};
  function load() {
    try { const raw = JSON.parse(localStorage.getItem(LS) || 'null'); store = raw && raw.v === 2 ? Object.assign(blank(), raw) : blank(); } catch (e) { store = blank(); }
    if (!store.flags) { const b = blank(); store.flags = b.flags; store.mnotes = b.mnotes; }
    if (!store.pardons) store.pardons = [];
    if (!store.quizzes) { const b = blank(); ['quizzes', 'attempts', 'fees', 'feeUploads', 'examTT', 'hall', 'leaves', 'doubts', 'fbWindow', 'fbResp', 'fbDone'].forEach(function (k) { store[k] = b[k]; }); }
    bust(); seedOnce();
    bust();
  }
  load();
  /* a starting edit record and pardon, so the attendance-records screens aren't empty */
  function seedOnce() {
    if (store.seeded) return;
    store.seeded = true;
    let d = addDays(today(), -1), n = 0; while (!isClassDay(d) && n++ < 10) d = addDays(d, -1);
    const c = classesOn('CSE-5A', d).filter(function (x) { return x.subj; })[0];
    if (c) {
      const vs = sessionVersions('CSE-5A', d, c);
      const t = STAFF.filter(function (x) { return (x.role === 'teacher' || x.role === 'hod') && teaches(x.id, c.subj, 'CSE-5A'); })[0];
      if (vs.length && vs[0].absent.length && t) store.sessions[sessKey('CSE-5A', d, c.pid)] = { versions: [clone(vs[0]), { absent: vs[0].absent.slice(1), at: stamp(d, 990), by: t.name, reason: 'Was at the placement talk with the HOD\'s permission' }] };
    }
    const list = sectionStudents('ECE-3A');
    for (let i = 0; i < list.length && !store.pardons.length; i++) {
      for (let dd = addDays(today(), -12); dd < today(); dd = addDays(dd, 1)) {
        const miss = classesOn('ECE-3A', dd).filter(function (x) { return x.subj && !genPresent(list[i], dd, x); });
        if (miss.length >= 2) { miss.forEach(function (x) { store.pardons.push({ id: 'pd-seed-' + x.pid, usn: list[i].usn, section: 'ECE-3A', date: dd, pid: x.pid, subj: x.subj, by: 'H002', at: stamp(addDays(dd, 2), 700), reason: 'Bereavement in the family; leave approved by the HOD' }); }); break; }
      }
    }
    bust();
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) { /* storage full or blocked */ } bust(); }
  function log(who, what) { store.audit.unshift({ at: now(), real: new Date().toISOString(), who: who, what: what }); store.audit = store.audit.slice(0, 300); }

  /* ---------- caches ---------- */
  function bust() { C = {}; }
  function cached(k, fn) { if (!(k in C)) C[k] = fn(); return C[k]; }

  function students() {
    return cached('students', function () {
      if (!store.imported.length) return GEN;
      const have = {}; GEN.forEach(function (s) { have[s.usn] = 1; });
      return GEN.concat(store.imported.filter(function (s) { return !have[s.usn]; }));
    });
  }
  function student(usn) { usn = String(usn || '').trim().toUpperCase(); return cached('st' + usn, function () { return students().filter(function (s) { return s.usn === usn; })[0] || null; }); }
  function sectionStudents(sec) { return cached('ss' + sec, function () { return students().filter(function (s) { return s.section === sec; }); }); }
  function staff(id) { return STF[id] || null; }

  /* ---------- calendar ---------- */
  function dayInfo(date) {
    const o = store.calendar[date];
    const b = getBase(date);
    if (o) return { type: o.type, label: o.label || TYPES[o.type].label, kind: TYPES[o.type].kind, tt: o.type === 'regular' ? b.tt : null, custom: true };
    return { type: b.type, label: b.label || TYPES[b.type].label, kind: TYPES[b.type].kind, tt: b.tt };
  }
  function isClassDay(date) { const i = dayInfo(date); return i.kind === 'class' && i.tt !== null && i.tt !== undefined && i.tt < 5; }
  function nextClassDay(date) { let d = addDays(date, 1), n = 0; while (!isClassDay(d) && n++ < 40) d = addDays(d, 1); return d; }

  function ttFor(sec, date) {
    let tt = BASE_TT[sec] || {};
    store.timetables.forEach(function (t) { if (t.section === sec && t.status === 'approved' && t.from <= date) tt = t.grid; });
    return tt;
  }
  /* classes for a section on a date: [{pid, period, subj}] (free periods have subj null) */
  function classesOn(sec, date) {
    return cached('cl' + sec + date, function () {
      const info = dayInfo(date), out = [];
      if (!isClassDay(date)) return out;
      const row = ttFor(sec, date)[info.tt] || {};
      const len = DAY_LEN[info.tt];
      PERIODS.slice(0, len).forEach(function (p) { const v = row[p.id]; out.push({ pid: p.id, period: p, subj: v && SUBJ[v] ? v : null, free: v && !SUBJ[v] ? v : null }); });
      while (out.length && !out[out.length - 1].subj) out.pop(); // the day ends after the last class
      return out;
    });
  }

  /* ---------- notification batches (absences only) ---------- */
  function batchesFor(date) { if (!isClassDay(date)) return []; return (store.batches[wd(date)] || []).slice().sort(function (a, b) { return a - b; }); }
  function lastBatch(date) { const b = batchesFor(date); return b.length ? b[b.length - 1] : null; }
  /* the batch that carries something marked at stamp s */
  function deliveryFor(s) {
    const d = stDate(s), m = stMin(s);
    const b = batchesFor(d).filter(function (x) { return x >= m; })[0];
    if (b !== undefined) return { at: stamp(d, b), late: false };
    const nd = nextClassDay(d), nb = batchesFor(nd)[0];
    return { at: stamp(nd, nb === undefined ? 625 : nb), late: true };
  }
  function nextBatchAfter(s) { return deliveryFor(s).at; }

  /* ---------- attendance ---------- */
  function sessKey(sec, date, pid) { return sec + '|' + date + '|' + pid; }
  function genMarkedAt(date, c) { return stamp(date, c.period.end + 5); }
  /* the versions of a session: generated history has one, the teacher's saves add more */
  function sessionVersions(sec, date, c) {
    const k = sessKey(sec, date, c.pid), s = store.sessions[k];
    if (s) return s.versions;
    const at = genMarkedAt(date, c);
    if (date > today() || date < HIST_START || at > now()) return [];
    return cached('gv' + k, function () {
      const absent = sectionStudents(sec).filter(function (st) { return !st.imported && !genPresent(st, date, c); }).map(function (st) { return st.usn; });
      return [{ absent: absent, at: at, gen: true }];
    });
  }
  function genPresent(st, date, c) {
    let p = st.base;
    if (wd(date) === 0) p -= 0.03;
    if (c.period.start >= 795) p -= 0.03;
    if (hash(st.usn + date + 'off') < 0.025) p -= 0.6; // the odd day off
    return hash(st.usn + '|' + date + '|' + c.pid) < p;
  }
  /* true / false = present / absent, null = not taken yet */
  function presentAt(st, date, c) {
    const v = sessionVersions(st.section, date, c);
    if (!v.length) return null;
    return v[v.length - 1].absent.indexOf(st.usn) < 0;
  }
  /* absences excused (pardoned) by the admin, HOD or Principal are taken out of the count */
  function isExcused(usn, date, pid) { return store.pardons.some(function (p) { return p.usn === usn && p.date === date && p.pid === pid; }); }
  /* attendance is checked up to each internal test, so the runway counts classes until the next one */
  const TESTS = (function () { const seen = {}, out = []; CAL.forEach(function (r) { if (r[1] === 'test' && !seen[r[3] && r[3].code]) { seen[r[3] && r[3].code] = 1; out.push({ date: r[0], label: r[2], code: r[3] && r[3].code }); } }); return out; })();
  function nextTest() { const t = today(); return TESTS.filter(function (x) { return x.date > t; })[0] || { date: addDays(RANGE_END, 1), label: 'End of semester' }; }
  function tallyStudent(st) {
    return cached('ty' + st.usn, function () {
      const per = {}; sectionSubjects(st.section).forEach(function (s) { per[s.id] = { held: 0, att: 0, rem: 0, excused: 0 }; });
      const days = {};
      const t = today(), cutoff = nextTest().date;
      for (let d = HIST_START; d <= RANGE_END; d = addDays(d, 1)) {
        const cls = classesOn(st.section, d);
        if (!cls.length) continue;
        let h = 0, a = 0; const miss = [];
        cls.forEach(function (c) {
          if (!c.subj || !per[c.subj]) return;
          if (d > t) { if (d < cutoff) per[c.subj].rem++; return; }
          const pr = presentAt(st, d, c);
          if (pr === null) { if (d === t && d < cutoff) per[c.subj].rem++; return; }
          if (!pr && isExcused(st.usn, d, c.pid)) { per[c.subj].excused++; return; }
          per[c.subj].held++; h++;
          if (pr) { per[c.subj].att++; a++; } else miss.push(c);
        });
        if (h) days[d] = { held: h, att: a, miss: miss };
      }
      let H = 0, A = 0, R = 0;
      Object.keys(per).forEach(function (k) { H += per[k].held; A += per[k].att; R += per[k].rem; });
      return { per: per, held: H, att: A, rem: R, pct: H ? A / H * 100 : null, days: days };
    });
  }
  /* how many of the remaining classes can be missed and still finish at the minimum */
  function budget(att, held, rem) { const f = MIN / 100; return Math.floor(att + rem - f * (held + rem) + 1e-9); }
  function weeklyPct(st) {
    const t = tallyStudent(st), w = [];
    Object.keys(t.days).sort().forEach(function (d) { const i = Math.floor((dateOf(d) - dateOf(HIST_START)) / 6048e5); if (!w[i]) w[i] = { h: 0, a: 0 }; w[i].h += t.days[d].held; w[i].a += t.days[d].att; });
    return w.filter(Boolean).map(function (x) { return x.a / x.h * 100; });
  }

  /* ---------- teaching lists (teachers pick them; the HOD can correct them) ---------- */
  function defaultTeaching(tid) {
    const out = [];
    SUBJECTS.forEach(function (s) { if (DEFAULT_TEACHER[s.id] === tid) SECTIONS.forEach(function (sec) { if (sec.dept === s.dept && sec.sem === s.sem) out.push({ subj: s.id, section: sec.id }); }); });
    return out;
  }
  function teaching(tid) { const t = store.teach[tid]; return t ? t.list : defaultTeaching(tid); }
  function teachingConfirmed(tid) { return !!(store.teach[tid] && store.teach[tid].confirmed); }
  function setTeaching(tid, list, who) {
    store.teach[tid] = { list: list, confirmed: true, by: who, at: now() };
    log(who, (who === staff(tid).name ? 'Updated own' : 'Corrected ' + staff(tid).name + '\'s') + ' subject list (' + list.length + ' classes)');
    save();
  }
  function teaches(tid, subj, sec) { return teaching(tid).some(function (x) { return x.subj === subj && x.section === sec; }); }
  function teacherSections(tid) { const o = {}; teaching(tid).forEach(function (x) { o[x.section] = 1; }); return Object.keys(o).sort(); }
  function teachersOf(subj, sec) { return STAFF.filter(function (s) { return (s.role === 'teacher' || s.role === 'hod') && teaches(s.id, subj, sec); }); }

  function sessionsFor(tid, date) {
    const out = [];
    teacherSections(tid).forEach(function (sec) {
      classesOn(sec, date).forEach(function (c) {
        if (!c.subj || !teaches(tid, c.subj, sec)) return;
        const k = sessKey(sec, date, c.pid);
        out.push({ key: k, section: sec, date: date, pid: c.pid, period: c.period, subj: c.subj, c: c, taken: sessionVersions(sec, date, c).length > 0, own: !!store.sessions[k] });
      });
    });
    return out.sort(function (a, b) { return a.period.start - b.period.start; });
  }
  function findSession(key) {
    const p = key.split('|'), c = classesOn(p[0], p[1]).filter(function (x) { return x.pid === p[2]; })[0];
    if (!c || !c.subj) return null;
    return { key: key, section: p[0], date: p[1], pid: p[2], period: c.period, subj: c.subj, c: c, taken: sessionVersions(p[0], p[1], c).length > 0, edits: store.sessions[key] ? store.sessions[key].versions.length - 1 : 0 };
  }
  /* teachers can take or correct any class that has started, with no time limit; every change is recorded */
  function canCorrect(sess) {
    if (sess.date > today()) return false;
    if (sess.date < today()) return true;
    return nowMin() >= sess.period.start - 10;
  }
  function saveSession(sess, absent, who, reason) {
    const k = sess.key, cur = store.sessions[k];
    const versions = cur ? cur.versions : clone(sessionVersions(sess.section, sess.date, sess.c));
    versions.push({ absent: absent, at: now(), by: who, reason: reason || '' });
    store.sessions[k] = { versions: versions };
    log(who, (versions.length > 1 ? 'Edited' : 'Took') + ' attendance: ' + SUBJ[sess.subj].short + ' ' + SEC[sess.section].label + ', ' + fmtShort(sess.date) + ' period ' + sess.period.label + ', ' + absent.length + ' absent' + (reason ? ' (reason: ' + reason + ')' : ''));
    save();
  }
  /* the edit record: every change after the first publish, with old and new values */
  function editRecords(filter) {
    const out = [];
    Object.keys(store.sessions).forEach(function (k) {
      const p = k.split('|'), vs = store.sessions[k].versions;
      const c = classesOn(p[0], p[1]).filter(function (x) { return x.pid === p[2]; })[0];
      for (let i = 1; i < vs.length; i++) {
        const a = vs[i - 1].absent, b = vs[i].absent, ch = [];
        sectionStudents(p[0]).forEach(function (st) { const was = a.indexOf(st.usn) >= 0, is = b.indexOf(st.usn) >= 0; if (was !== is) ch.push({ usn: st.usn, from: was ? 'Absent' : 'Present', to: is ? 'Absent' : 'Present' }); });
        if (!ch.length) continue;
        out.push({ id: k + '#' + i, key: k, section: p[0], date: p[1], pid: p[2], period: PER[p[2]], subj: c ? c.subj : null, at: vs[i].at, by: vs[i].by, reason: vs[i].reason || '', changes: ch });
      }
    });
    return out.filter(filter || function () { return true; }).sort(function (x, y) { return x.at < y.at ? 1 : -1; });
  }
  function absencesOf(st) {
    const out = [];
    for (let d = HIST_START; d <= today(); d = addDays(d, 1)) classesOn(st.section, d).forEach(function (c) { if (c.subj && presentAt(st, d, c) === false) out.push({ date: d, pid: c.pid, period: c.period, subj: c.subj, excused: isExcused(st.usn, d, c.pid) }); });
    return out.reverse();
  }
  function pardon(usn, items, reason, by) {
    const st = student(usn);
    items.forEach(function (it) { if (!isExcused(st.usn, it.date, it.pid)) store.pardons.push({ id: 'pd' + Date.now() + it.pid + it.date, usn: st.usn, section: st.section, date: it.date, pid: it.pid, subj: it.subj, by: by, at: now(), reason: reason }); });
    log(staff(by).name, 'Excused ' + items.length + ' absence' + (items.length > 1 ? 's' : '') + ' for ' + st.name + ' (' + reason + ')');
    save();
  }
  function pardons(filter) { return store.pardons.filter(filter || function () { return true; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }

  /* ---------- marks (IA tests /25 averaged, assignment /10, project or lab /15, SEE /100) ---------- */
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
  const MARK_FIELDS = { ia1: ['IA test 1', 25], ia2: ['IA test 2', 25], ia3: ['IA test 3', 25], asg: ['Assignment', 10], prj: ['Project / lab', 15] };
  function saveMarks(sid, sec, field, values, who) {
    Object.keys(values).forEach(function (usn) {
      if (!store.marks[usn]) store.marks[usn] = {};
      if (!store.marks[usn][sid]) store.marks[usn][sid] = {};
      const v = values[usn];
      if (v === '' || v === null) delete store.marks[usn][sid][field]; else store.marks[usn][sid][field] = v;
    });
    store.markPubs.push({ id: 'mp' + Date.now(), subj: sid, section: sec, field: field, at: now(), by: who });
    log(who, 'Published ' + MARK_FIELDS[field][0] + ' marks: ' + SUBJ[sid].short + ' ' + SEC[sec].label);
    save();
  }
  /* placeholder grading scheme until the college sends its own */
  const GRADES = [[90, 10, 'O'], [80, 9, 'A+'], [70, 8, 'A'], [60, 7, 'B+'], [55, 6, 'B'], [50, 5, 'C'], [40, 4, 'P'], [0, 0, 'F']];
  const SEE_PASS = 35;
  function gradeOf(total, see) { if (see !== undefined && see < SEE_PASS) return GRADES[GRADES.length - 1]; for (let i = 0; i < GRADES.length; i++) if (total >= GRADES[i][0] - 1e-9) return GRADES[i]; return GRADES[GRADES.length - 1]; }
  function prevSems(st) {
    return cached('ps' + st.usn, function () {
      const out = [];
      for (let s = 1; s < st.sem; s++) out.push({ sem: s, credits: 20, sgpa: st.imported ? null : Math.round(Math.min(9.8, Math.max(5.2, 4.2 + st.skill * 5.6 + (hash(st.usn + 'sg' + s) - 0.5) * 1.2)) * 100) / 100 });
      return out.filter(function (x) { return x.sgpa !== null; });
    });
  }

  /* ---------- subject library ---------- */
  const SEM_START = RANGE_START;
  function genFiles() {
    const out = [];
    SUBJECTS.forEach(function (s) {
      const secs = SECTIONS.filter(function (x) { return x.dept === s.dept && x.sem === s.sem; }).map(function (x) { return x.id; });
      const by = DEFAULT_TEACHER[s.id], j = Math.floor(hash(s.id + 'j') * 9);
      for (let m = 1; m <= 5; m++) {
        const nd = addDays(SEM_START, 6 + (m - 1) * 19 + j), qd = addDays(nd, 6 + Math.floor(hash(s.id + m) * 6));
        out.push({ id: 'g-' + s.id + '-n' + m, subj: s.id, sections: secs, kind: 'notes', module: m, title: 'Module ' + m + ' notes', created: stamp(nd, 1020 + m), by: by, gen: true, size: 180 + Math.floor(hash(s.id + 'n' + m) * 900) });
        out.push({ id: 'g-' + s.id + '-q' + m, subj: s.id, sections: secs, kind: 'qb', module: m, title: 'Module ' + m + ' question bank', created: stamp(qd, 1080 + m), by: by, gen: true, size: 60 + Math.floor(hash(s.id + 'q' + m) * 200) });
      }
      const a1 = addDays(SEM_START, 34 + j), a2 = addDays(today(), -2 - Math.floor(hash(s.id + 'a2') * 6));
      out.push({ id: 'g-' + s.id + '-a1', subj: s.id, sections: secs, kind: 'assignment', title: 'Assignment 1', created: stamp(a1, 990), due: addDays(a1, 10), by: by, gen: true, size: 90 });
      out.push({ id: 'g-' + s.id + '-a2', subj: s.id, sections: secs, kind: 'assignment', title: 'Assignment 2', created: stamp(a2, 990), due: addDays(today(), Math.floor(hash(s.id + 'due') * 3)), by: by, gen: true, size: 110 });
      if (!s.lab) out.push({ id: 'g-' + s.id + '-p1', subj: s.id, sections: secs, kind: 'project', title: 'Mini-project brief', created: stamp(addDays(SEM_START, 28 + j), 1000), due: '2026-12-15', by: by, gen: true, size: 140 });
    });
    return out.filter(function (f) { return stDate(f.created) <= today(); });
  }
  const GEN_FILES = genFiles();
  function allFiles() {
    return cached('files', function () {
      const over = {}; store.files.forEach(function (f) { over[f.id] = f; });
      return GEN_FILES.filter(function (f) { return !over[f.id]; }).concat(store.files).filter(function (f) { return !f.deleted && f.created <= now(); });
    });
  }
  function filesFor(sec, sid) { return allFiles().filter(function (f) { return f.subj === sid && f.sections.indexOf(sec) >= 0; }); }
  function file(id) { return allFiles().filter(function (f) { return f.id === id; })[0] || GEN_FILES.filter(function (f) { return f.id === id; })[0] || store.files.filter(function (f) { return f.id === id; })[0] || null; }
  function saveFile(rec, who) {
    const i = store.files.findIndex(function (f) { return f.id === rec.id; });
    const gen = GEN_FILES.filter(function (f) { return f.id === rec.id; })[0];
    if (i >= 0) store.files[i] = rec;
    else store.files.push(rec);
    log(who, (rec.version > 1 || gen ? 'Replaced ' : 'Uploaded ') + SUBJ[rec.subj].short + ': ' + rec.title + ' for ' + rec.sections.map(function (s) { return SEC[s].label; }).join(', '));
    save();
  }
  function markSubjectSeen(user, sid) { if (!store.fileSeen[user]) store.fileSeen[user] = {}; store.fileSeen[user][sid] = now(); save(); }
  function subjectSeen(user, sid) { return (store.fileSeen[user] || {})[sid] || addDays(today(), -4) + 'T00:00'; }
  function setOffline(user, fid, on) { if (!store.offline[user]) store.offline[user] = {}; if (on) store.offline[user][fid] = 1; else delete store.offline[user][fid]; save(); }
  function isOffline(user, fid) { return !!(store.offline[user] || {})[fid]; }

  /* ---------- announcements ---------- */
  function genAnns() {
    const d = function (n) { return addDays(today(), -n); };
    const L = [
      { id: 'ga1', from: 'P001', aud: { scope: 'college' }, title: 'Internal Test 3 timetable released', body: 'Internal Test 3 runs from 21 to 23 December, followed by lab tests from 24 December. The full timetable is attached. Seating plans will be put up the day before.', created: stamp(d(1), 990), pinned: true, expires: '2026-12-23', attach: ['IT3-timetable.pdf'] },
      { id: 'ga2', from: 'P001', aud: { scope: 'college' }, title: 'College closed on Friday for Kanakadasa Jayanthi', body: 'The college remains closed on Friday 27 November. Classes resume on Saturday with Blue Book verification.', created: stamp(addDays('2026-11-27', -3), 1050), urgent: true },
      { id: 'ga3', from: 'H001', aud: { scope: 'sections', sections: ['CSE-3A', 'CSE-3B', 'CSE-5A', 'CSE-5B'] }, title: 'Department hackathon: registrations open', body: 'Teams of up to 4. Register with your class teacher by 5 December. Problem statements are attached.', created: stamp(d(6), 690), attach: ['hackathon-problems.pdf'] },
      { id: 'ga4', from: 'H002', aud: { scope: 'sections', sections: ['ECE-5A', 'ECE-5B'] }, title: 'Industrial visit on 4 December', body: 'Fifth semester ECE visits the regional telecom exchange. Buses leave at 8:00 AM. Carry your ID card; consent forms are attached.', created: stamp(d(4), 960), attach: ['consent-form.pdf'] },
      { id: 'ga5', from: 'T003', aud: { scope: 'sections', sections: ['CSE-5A'] }, title: 'Bring your lab records on Thursday', body: 'Lab records will be checked and signed during the DBMS lab on Thursday.', created: stamp(d(2), 1110) },
      { id: 'ga6', from: 'T001', aud: { scope: 'sections', sections: ['CSE-3A'] }, title: 'Class representatives meeting', body: 'Both CRs, please meet me in the staff room at 1:00 PM tomorrow.', created: stamp(d(9), 760) },
      { id: 'ga7', from: 'P001', aud: { scope: 'college' }, title: 'Attendance condonation forms', body: 'Students below 75% in any subject must meet their class teacher before 10 December. Medical certificates have to be submitted in the office.', created: stamp(d(8), 1000), pinned: true, expires: '2026-12-10' },
      { id: 'ga8', from: 'H002', aud: { scope: 'sections', sections: ['ECE-3A', 'ECE-3B', 'ECE-5A', 'ECE-5B'] }, title: 'Guest lecture on 5G', body: 'Seminar hall, Wednesday 2:05 PM. Attendance is compulsory for all ECE students.', created: stamp(d(11), 900) },
      { id: 'ga9', from: 'T006', aud: { scope: 'sections', sections: ['ECE-3B'] }, title: 'Extra class for Network Analysis', body: 'Saturday 10:25 AM in room 204 to finish Module 4 before the test.', created: stamp(d(5), 1140) },
      { id: 'ga10', from: 'P001', aud: { scope: 'college' }, title: 'Sports day volunteers', body: 'Interested students can give their names to the physical education department by Friday.', created: stamp(d(13), 720) }
    ];
    return L.filter(function (a) { return a.created >= INBOX_START + 'T00:00'; }).map(function (a) { a.gen = true; return a; });
  }
  const GEN_ANNS = genAnns();
  function anns() { return cached('anns', function () { return GEN_ANNS.concat(store.anns).filter(function (a) { return (a.scheduled || a.created) <= now(); }).sort(function (a, b) { return (b.scheduled || b.created) < (a.scheduled || a.created) ? -1 : 1; }); }); }
  function allAnnsBy(sid) { return GEN_ANNS.concat(store.anns).filter(function (a) { return a.from === sid; }).sort(function (a, b) { return (b.scheduled || b.created) < (a.scheduled || a.created) ? -1 : 1; }); }
  function audienceSections(aud) {
    if (aud.scope === 'college') return SECTIONS.map(function (s) { return s.id; });
    return SECTIONS.filter(function (s) { return (aud.sections || []).indexOf(s.id) >= 0; }).map(function (s) { return s.id; });
  }
  function annFor(st) { return anns().filter(function (a) { return audienceSections(a.aud).indexOf(st.section) >= 0 && (!a.expires || a.expires >= today()); }); }
  function annForAll(st) { return anns().filter(function (a) { return audienceSections(a.aud).indexOf(st.section) >= 0; }); }
  /* which sections a person may announce to */
  function allowedSections(sf) {
    if (!sf) return [];
    if (sf.role === 'principal') return SECTIONS.map(function (s) { return s.id; });
    if (sf.role === 'hod') return SECTIONS.filter(function (s) { return s.dept === sf.dept; }).map(function (s) { return s.id; });
    if (sf.role === 'teacher') { const o = {}; teacherSections(sf.id).forEach(function (s) { o[s] = 1; }); if (sf.classOf) o[sf.classOf] = 1; return Object.keys(o).sort(); }
    return [];
  }
  function postAnn(a, who) {
    const sf = staff(a.from);
    const ok = allowedSections(sf);
    const target = a.aud.scope === 'college' ? null : a.aud.sections;
    if (a.aud.scope === 'college' && sf.role !== 'principal') throw new Error('Only the Principal can announce to the whole college');
    if (target && target.some(function (s) { return ok.indexOf(s) < 0; })) throw new Error('You can only announce to sections you are in charge of');
    a.id = 'an' + Date.now(); a.created = now();
    store.anns.push(a);
    log(who, 'Posted announcement "' + a.title + '" to ' + (a.aud.scope === 'college' ? 'the whole college' : a.aud.sections.length + ' section(s)') + (a.scheduled ? ', scheduled for ' + a.scheduled.replace('T', ' ') : ''));
    save();
  }
  function audienceSize(a) { const secs = audienceSections(a.aud); let n = 0; secs.forEach(function (s) { n += sectionStudents(s).length; }); return n; }
  function seenCount(a) {
    const real = Object.keys(store.seen[a.id] || {});
    if (!a.gen) return real.length;
    const n = audienceSize(a), age = (dateOf(today()) - dateOf(stDate(a.created))) / 864e5;
    const frac = Math.min(0.97, 0.55 + age * 0.06);
    const base = Math.floor(n * frac);
    return Math.min(n, base + real.length);
  }
  function markSeen(aid, usn) { if (!store.seen[aid]) store.seen[aid] = {}; if (!store.seen[aid][usn]) { store.seen[aid][usn] = 1; save(); } }

  /* ---------- inbox: one per student (the parent sees the same items) ---------- */
  function inboxFor(st) {
    return cached('ib' + st.usn + now(), function () {
      const items = [], N = now();
      const add = function (it) { if (it.delivered <= N && it.delivered >= INBOX_START) items.push(it); };
      // 1) absences, batched
      for (let d = INBOX_START; d <= today(); d = addDays(d, 1)) {
        const groups = {};
        classesOn(st.section, d).forEach(function (c) {
          if (!c.subj) return;
          const vs = sessionVersions(st.section, d, c);
          let sentAbsent = null, pendingIdx = -1;
          for (let i = 0; i < vs.length; i++) {
            const v = vs[i], abs = v.absent.indexOf(st.usn) >= 0;
            const dl = deliveryFor(v.at);
            const next = vs[i + 1];
            const replacedBeforeSend = next && next.at < dl.at; // corrected before its batch went out
            if (replacedBeforeSend) continue;
            if (sentAbsent === null) { if (abs) { const g = groups[dl.at] || (groups[dl.at] = { list: [], late: dl.late, marked: v.at }); g.list.push(c); g.marked = v.at > g.marked ? v.at : g.marked; } sentAbsent = abs; }
            else if (abs !== sentAbsent) {
              add({ id: 'cor-' + st.usn + d + c.pid + i, cat: 'attendance', title: abs ? 'Correction: marked absent in ' + SUBJ[c.subj].short : 'Correction: now marked present in ' + SUBJ[c.subj].short, body: fmtShort(d) + ', period ' + c.period.label + ' (' + clock(c.period.start) + '). Corrected by the teacher at ' + clock(stMin(v.at)) + (dl.late ? ' on ' + fmtShort(stDate(v.at)) : '') + '.', from: v.by || teacherName(c.subj, st.section), created: v.at, delivered: dl.at, late: dl.late, link: { tab: 'attendance', arg: d } });
              sentAbsent = abs;
            }
            pendingIdx = i;
          }
        });
        Object.keys(groups).forEach(function (at) {
          const g = groups[at];
          const list = g.list.map(function (c) { return SUBJ[c.subj].short + ' ' + clock(c.period.start); }).join(', ');
          add({ id: 'abs-' + st.usn + at, cat: 'attendance', title: (stDate(at) === d ? 'Absent today: ' : 'Absent on ' + fmtShort(d) + ': ') + list, body: g.list.length + ' class' + (g.list.length > 1 ? 'es' : '') + ' marked absent. Tap to see the day.', from: 'Attendance', created: g.marked, delivered: at, late: g.late, link: { tab: 'attendance', arg: d } });
        });
      }
      // 2) low-attendance warnings
      const t = tallyStudent(st);
      Object.keys(t.per).forEach(function (sid) {
        const p = t.per[sid]; if (!p.held) return;
        const pct = p.att / p.held * 100, left = canSkip(p.att, p.held, MIN);
        const lastAbs = Object.keys(t.days).sort().reverse().filter(function (d) { return t.days[d].miss.some(function (c) { return c.subj === sid; }); })[0];
        if (!lastAbs) return;
        const c = t.days[lastAbs].miss.filter(function (x) { return x.subj === sid; }).pop();
        const vs = sessionVersions(st.section, lastAbs, c);
        const at = deliveryFor(vs[vs.length - 1].at).at;
        if (pct < MIN) add({ id: 'low-' + st.usn + sid + at, cat: 'attendance', urgent: true, title: SUBJ[sid].short + ' has dropped below ' + MIN + '% (' + pct.toFixed(1) + '%)', body: needToReach(p.att, p.held, MIN) <= p.rem ? 'Attend the next ' + needToReach(p.att, p.held, MIN) + ' ' + SUBJ[sid].short + ' classes in a row to get back to ' + MIN + '%.' : 'Even attending every remaining class, the best possible is ' + ((p.att + p.rem) / (p.held + p.rem) * 100).toFixed(1) + '%. Please meet your class teacher.', from: 'Attendance', created: at, delivered: at, link: { tab: 'home' } });
        else if (left <= 2) add({ id: 'edge-' + st.usn + sid + at, cat: 'attendance', title: left === 0 ? 'No more ' + SUBJ[sid].short + ' classes can be missed' : 'Only ' + left + ' more ' + SUBJ[sid].short + ' class' + (left > 1 ? 'es' : '') + ' can be missed', body: 'You are at ' + pct.toFixed(1) + '% in ' + SUBJ[sid].name + '.', from: 'Attendance', created: at, delivered: at, link: { tab: 'home' } });
      });
      // 3) announcements (immediate)
      annForAll(st).forEach(function (a) {
        const at = a.scheduled || a.created;
        add({ id: 'ann-' + a.id, cat: 'announcements', urgent: !!a.urgent, pinned: !!a.pinned && (!a.expires || a.expires >= today()), expires: a.expires, title: a.title, body: a.body, from: staff(a.from).name, created: a.created, delivered: at, scheduled: !!a.scheduled, link: { tab: 'news', arg: a.id }, ann: a.id });
      });
      // 4) study material + assignments (immediate) + reminders
      allFiles().filter(function (f) { return f.sections.indexOf(st.section) >= 0; }).forEach(function (f) {
        const s = SUBJ[f.subj], at = f.updated || f.created;
        const what = f.kind === 'notes' ? 'New notes' : f.kind === 'qb' ? 'New question bank' : f.kind === 'assignment' ? 'New assignment' : 'New project';
        add({ id: 'f-' + f.id + (f.version || 1), cat: f.kind === 'assignment' || f.kind === 'project' ? 'assignments' : 'material', title: (f.version > 1 ? 'Updated: ' : what + ': ') + s.short + ' ' + (f.module ? 'Module ' + f.module + (f.kind === 'qb' ? ' question bank' : ' notes') : f.title) + (f.version > 1 && f.module ? '' : ''), body: (f.kind === 'assignment' || f.kind === 'project') && f.due ? 'Due ' + fmtShort(f.due) + '.' : s.name, from: staff(f.by) ? staff(f.by).name : 'Teacher', created: at, delivered: at, link: { tab: 'subjects', arg: f.subj + '/' + f.id } });
        if (f.due && (f.kind === 'assignment' || f.kind === 'project')) {
          const r1 = stamp(addDays(f.due, -1), 1080), r2 = stamp(f.due, 480);
          if (r1 > f.created) add({ id: 'r1-' + f.id, cat: 'assignments', title: 'Due tomorrow: ' + s.short + ' ' + f.title, body: 'Due ' + fmtShort(f.due) + '.', from: 'Reminder', created: r1, delivered: r1, link: { tab: 'subjects', arg: f.subj + '/' + f.id } });
          if (r2 > f.created) add({ id: 'r2-' + f.id, cat: 'assignments', urgent: false, title: 'Due today: ' + s.short + ' ' + f.title, body: 'Due today, ' + fmtShort(f.due) + '.', from: 'Reminder', created: r2, delivered: r2, link: { tab: 'subjects', arg: f.subj + '/' + f.id } });
        }
      });
      // 5) marks
      sectionSubjects(st.section).forEach(function (s, i) {
        const at = stamp(addDays('2026-11-24', i % 4), 1020 + i * 7);
        add({ id: 'mk-ia2-' + s.id, cat: 'marks', title: 'IA test 2 marks published for ' + s.short, body: s.name, from: teacherName(s.id, st.section), created: at, delivered: at, link: { tab: 'marks' } });
      });
      store.markPubs.filter(function (m) { return m.section === st.section; }).forEach(function (m) {
        add({ id: 'mk-' + m.id, cat: 'marks', title: MARK_FIELDS[m.field][0] + ' marks published for ' + SUBJ[m.subj].short, body: SUBJ[m.subj].name, from: m.by, created: m.at, delivered: m.at, link: { tab: 'marks' } });
      });
      // 6) timetable + calendar
      const cal = [
        { id: 'cal-kj', title: 'Holiday on Fri 27 Nov', body: 'Kanakadasa Jayanthi. No classes.', at: '2026-11-24T17:00' },
        { id: 'cal-bb', title: 'Sat 28 Nov follows the Wednesday timetable', body: 'Blue Book verification day.', at: '2026-11-26T17:30' },
        { id: 'cal-it3', title: 'Exam timetable out: Internal Test 3', body: '21 to 23 December, then lab tests.', at: stamp(addDays(today(), -1), 992) }
      ];
      cal.forEach(function (c) { add({ id: c.id, cat: 'timetable', title: c.title, body: c.body, from: 'College office', created: c.at, delivered: c.at, link: { tab: 'calendar' } }); });
      store.calNews.forEach(function (c) { add({ id: 'cn-' + c.id, cat: 'timetable', title: c.title, body: c.body, from: c.by, created: c.at, delivered: c.at, link: { tab: 'calendar' } }); });
      store.timetables.filter(function (x) { return x.status === 'approved' && x.section === st.section && x.decidedAt; }).forEach(function (x) {
        add({ id: 'tt-' + x.id, cat: 'timetable', title: 'New timetable from ' + fmtShort(x.from), body: 'Your section\'s timetable changes from ' + fmtShort(x.from) + '. Tap to see it.', from: x.decidedBy, created: x.decidedAt, delivered: x.decidedAt, link: { tab: 'calendar' } });
      });
      // 7) exams: priority, can't be muted
      const tt = examTT(st.section), ttBy = staff(tt.by);
      add({ id: 'ex-tt-' + st.section + '-' + (tt.version || 1), cat: 'exams', urgent: true, title: (tt.version > 1 ? 'Exam timetable updated: ' : 'Exam timetable posted: ') + tt.title, body: tt.changes && tt.changes.length ? tt.changes.join('; ') + '.' : 'Dates and times for ' + SEC[st.section].label + '. Tap to see them.', from: ttBy ? ttBy.name : 'College office', created: tt.at, delivered: tt.at, link: { tab: 'exams' } });
      const hl = hallOf(st);
      if (hl) add({ id: 'ex-hl-' + st.usn + '-' + (hl.version || 1), cat: 'exams', urgent: true, title: hl.version > 1 ? 'Hall ticket updated' : 'Hall ticket and seat posted', body: hl.changes && hl.changes.length ? 'Changed: ' + hl.changes.join(', ') + '.' : hl.no + ' · ' + hl.room + ', seat ' + hl.seat, from: staff(hl.by) ? staff(hl.by).name : 'College office', created: hl.at, delivered: hl.at, link: { tab: 'exams' } });
      // 8) fees: payment recorded at upload, reminders 7 days and 1 day before the due date
      const fees = feesOf(st);
      if (!store.fees[st.usn]) fees.forEach(function (f, i) { if (i === 3 && f.paid >= f.amount) add({ id: 'fee-gen-' + st.usn, cat: 'fees', title: 'Fee recorded: ' + f.head + ' ' + money(f.amount), body: 'Updated by Accounts. The accounts receipt prevails if the two differ.', from: 'Accounts office', created: FEE_UPDATED.at, delivered: FEE_UPDATED.at, link: { tab: 'fees' } }); });
      store.feeUploads.forEach(function (u) { u.changed.filter(function (c) { return c.usn === st.usn; }).forEach(function (c, i) { add({ id: 'fee-' + u.id + i + st.usn, cat: 'fees', title: 'Fee recorded: ' + c.head + (c.paid > 0 ? ' ' + money(c.paid) : ''), body: 'Updated by ' + u.by + '. The accounts receipt prevails if the two differ.', from: u.by, created: u.at, delivered: u.at, link: { tab: 'fees' } }); }); });
      fees.forEach(function (f) {
        if (f.paid >= f.amount) return;
        [[7, 'in 7 days'], [1, 'tomorrow']].forEach(function (r) { const at = stamp(addDays(f.due, -r[0]), 540); add({ id: 'feer-' + st.usn + f.head + r[0], cat: 'fees', title: f.head + ' due ' + r[1] + ': ' + money(f.amount - f.paid), body: 'Due ' + fmtShort(f.due) + '. Pay at the accounts office.', from: 'Reminder', created: at, delivered: at, link: { tab: 'fees' } }); });
      });
      // 9) quizzes
      quizzesFor(st).forEach(function (q) {
        add({ id: 'qz-' + q.id, cat: 'quizzes', title: 'New quiz: ' + q.title, body: q.questions.length + ' questions · ' + q.settings.duration + ' min · opens ' + fmtShort(stDate(q.opensAt)) + ' ' + clock(stMin(q.opensAt)), from: staff(q.by).name, created: q.created, delivered: q.created, link: { tab: 'quizzes', arg: q.id } });
        const a = attemptOf(q, st.usn);
        if (a && a.submitted) { const at = q.settings.results === 'submit' ? a.submitted : quizWindow(q).ends; const g = grade(q, a.answers); add({ id: 'qzr-' + q.id, cat: 'quizzes', title: 'Result ready: ' + q.title, body: 'Scored ' + g.score + ' / ' + g.max + (g.weak.length ? '. Work on: ' + g.weak.join(', ') : ''), from: staff(q.by).name, created: at, delivered: at, link: { tab: 'quizzes', arg: q.id } }); }
      });
      // 10) doubts answered, leave notes confirmed
      doubts(function (d) { return d.usn === st.usn; }).forEach(function (d) { d.replies.forEach(function (r, i) { add({ id: 'da-' + d.id + i, cat: 'doubts', title: 'Doubt answered: ' + SUBJ[d.subj].short, body: r.text, from: staff(r.by) ? staff(r.by).name : 'Teacher', created: r.at, delivered: r.at, link: { tab: 'requests', arg: d.id } }); }); });
      leaves(function (l) { return l.usn === st.usn && l.decidedAt; }).forEach(function (l) { add({ id: 'lc-' + l.id + l.status, cat: 'doubts', title: l.status === 'confirmed' ? 'Leave note teacher-confirmed' : 'Leave note not confirmed', body: fmtShort(l.from) + (l.to !== l.from ? ' – ' + fmtShort(l.to) : '') + '. ' + (l.note || 'Remember to hand in the signed leave letter.'), from: staff(l.teacher).name, created: l.decidedAt, delivered: l.decidedAt, link: { tab: 'requests', arg: l.id } }); });
      return items.sort(function (a, b) { return a.delivered < b.delivered ? 1 : a.delivered > b.delivered ? -1 : (a.id < b.id ? 1 : -1); });
    });
  }
  /* absences waiting for the next batch (shown to staff and as a hint in the inbox) */
  function pendingAbsences(st) {
    const N = now(), out = [];
    classesOn(st.section, today()).forEach(function (c) {
      if (!c.subj) return;
      const vs = sessionVersions(st.section, today(), c); if (!vs.length) return;
      const v = vs[vs.length - 1];
      if (v.absent.indexOf(st.usn) >= 0) { const dl = deliveryFor(v.at); if (dl.at > N) out.push({ c: c, at: dl.at }); }
    });
    return out;
  }
  function teacherName(sid, sec) { const t = teachersOf(sid, sec)[0]; return t ? t.name : 'Teacher'; }
  function clock(m) { const h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + p2(mm); }
  function money(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
  function fmtShort(d) { const x = dateOf(d); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getDay()] + ' ' + x.getDate() + ' ' + MON[x.getMonth()]; }
  function isRead(user, id) { return !!(store.read[user] || {})[id]; }
  function markRead(user, ids) { if (!store.read[user]) store.read[user] = {}; let ch = false; ids.forEach(function (i) { if (!store.read[user][i]) { store.read[user][i] = 1; ch = true; } }); if (ch) save(); }
  function wasPushed(user, id) { return !!(store.pushed[user] || {})[id]; }
  function markPushed(user, ids) { if (!store.pushed[user]) store.pushed[user] = {}; ids.forEach(function (i) { store.pushed[user][i] = 1; }); save(); }
  function muted(user) { return store.mute[user] || { material: false, assignments: false }; }
  function setMute(user, m) { store.mute[user] = m; save(); }

  /* ---------- accounts: students and parents use USN + 4-digit PIN ---------- */
  function pinHash(usn, who, pin) { return Math.floor(hash('present|' + usn + '|' + who + '|' + pin) * 1e12).toString(36); }
  const PRESET_DEVICE = { student: 'Android phone · Chrome', parent: 'Android phone · Chrome' };
  function unclaimedDemo(usn) { return /0(15|45)$/.test(usn); } // a couple of accounts per class left unclaimed to show the first-time flow
  function account(usn, who) {
    const st = student(usn); if (!st) return null;
    const a = (store.accounts[st.usn] || {})[who];
    if (a) return a.reset ? null : a;
    if (st.imported || unclaimedDemo(st.usn) || store.accounts[st.usn] && store.accounts[st.usn]['reset_' + who]) return null;
    return { hash: pinHash(st.usn, who, DEMO_PIN), hint: 'The demo PIN', at: stamp(addDays(SEM_START, who === 'student' ? 2 : 5), who === 'student' ? 1140 : 1260), device: PRESET_DEVICE[who], preset: true };
  }
  function lockState(usn, who) {
    const l = store.locks[usn + '|' + who];
    if (!l) return { fails: 0, locked: false };
    const left = l.until ? l.until - Date.now() : 0;
    if (l.until && left <= 0) { delete store.locks[usn + '|' + who]; save(); return { fails: 0, locked: false }; }
    return { fails: l.fails, locked: left > 0, left: left };
  }
  function tryPin(usn, who, pin) {
    const st = student(usn); if (!st) return { ok: false, err: 'nouser' };
    const a = account(st.usn, who); if (!a) return { ok: false, err: 'unclaimed' };
    const ls = lockState(st.usn, who);
    if (ls.locked) return { ok: false, err: 'locked', left: ls.left };
    if (a.hash === pinHash(st.usn, who, pin)) { delete store.locks[st.usn + '|' + who]; save(); return { ok: true }; }
    const k = st.usn + '|' + who, l = store.locks[k] || { fails: 0 };
    l.fails++;
    if (l.fails >= 5) { l.until = Date.now() + 15 * 60000; log(st.usn, (who === 'parent' ? 'Parent' : 'Student') + ' account locked for 15 minutes after 5 wrong PINs'); }
    store.locks[k] = l; save();
    return { ok: false, err: l.until ? 'locked' : 'wrong', fails: l.fails, hint: a.hint, left: l.until ? l.until - Date.now() : 0 };
  }
  function claim(usn, who, pin, hint, device) {
    const st = student(usn);
    if (!st) throw new Error('nouser');
    if (account(st.usn, who)) throw new Error('claimed');
    if (!/^\d{4}$/.test(pin)) throw new Error('pin');
    if (!hint.trim()) throw new Error('hint');
    if (hint.replace(/\D/g, '').indexOf(pin) >= 0 || hint.indexOf(pin) >= 0) throw new Error('hintpin');
    if (!store.accounts[st.usn]) store.accounts[st.usn] = {};
    store.accounts[st.usn][who] = { hash: pinHash(st.usn, who, pin), hint: hint.trim(), at: now(), device: device };
    delete store.accounts[st.usn]['reset_' + who];
    log(st.usn, (who === 'parent' ? 'Parent' : 'Student') + ' account set up on ' + device);
    save();
  }
  function resetPin(usn, who, by) {
    const st = student(usn);
    if (!store.accounts[st.usn]) store.accounts[st.usn] = {};
    delete store.accounts[st.usn][who];
    store.accounts[st.usn]['reset_' + who] = true;
    delete store.locks[st.usn + '|' + who];
    log(by, 'Reset the ' + who + ' PIN for ' + st.usn);
    save();
  }
  function staffLogin(email, password) {
    email = String(email || '').trim().toLowerCase();
    for (let i = 0; i < STAFF.length; i++) if (STAFF[i].email === email && STAFF[i].password === password) return STAFF[i];
    return null;
  }

  /* ---------- mentoring: mentees, notes, flags ---------- */
  function menteesOf(tid) { const t = STF[tid]; if (!t || !t.mentorOf) return []; return cached('me' + tid, function () { return students().filter(function (st) { return t.mentorOf.some(function (g) { return inGroup(st, g); }); }); }); }
  function mentorFor(usn) { const st = student(usn); if (!st) return null; return STAFF.filter(function (s) { return s.mentorOf && s.mentorOf.some(function (g) { return inGroup(st, g); }); })[0] || null; }
  const FLAG_CATS = { attendance: 'Attendance', marks: 'Internal marks', wellbeing: 'Wellbeing', discipline: 'Conduct', other: 'Other' };
  function mnotes(usn) { return store.mnotes[usn] || []; }
  function addMNote(usn, text, by) {
    if (!store.mnotes[usn]) store.mnotes[usn] = [];
    store.mnotes[usn].unshift({ id: 'n' + Date.now(), at: now(), by: by, text: text });
    log(staff(by).name, 'Added a mentor note on ' + student(usn).name);
    save();
  }
  function flagsAll() { return store.flags.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
  function flagsFor(usn) { return flagsAll().filter(function (f) { return f.usn === usn; }); }
  /* who sees a flag: the mentor who raised it, the student's class teacher and the department HOD */
  function flagsVisible(sf, asRole) {
    return flagsAll().filter(function (f) {
      const st = student(f.usn); if (!st) return false;
      if (asRole === 'mentor') return f.by === sf.id;
      if (asRole === 'teacher') return sf.classOf === st.section;
      if (asRole === 'hod') return sf.dept === st.dept;
      if (asRole === 'principal') return true;
      return false;
    });
  }
  function addFlag(f, by) {
    const st = student(f.usn), ct = classTeacherOf(st.section), hod = hodOf(st.dept);
    store.flags.push({ id: 'f' + Date.now(), usn: st.usn, by: by, cat: f.cat, level: f.level, text: f.text, at: now(), status: 'open', updates: [] });
    log(staff(by).name, 'Flagged ' + st.name + ' (' + FLAG_CATS[f.cat] + ', ' + f.level + ') to ' + [ct, hod].filter(Boolean).map(function (x) { return x.name; }).join(' and '));
    save();
  }
  function updateFlag(id, status, text, by) {
    const f = store.flags.filter(function (x) { return x.id === id; })[0]; if (!f) return;
    if (status) f.status = status;
    f.updates.push({ at: now(), by: by, text: text || '', status: f.status });
    log(staff(by).name, (status === 'resolved' ? 'Resolved' : status === 'ack' ? 'Acknowledged' : status === 'open' ? 'Reopened' : 'Replied to') + ' a flag on ' + student(f.usn).name);
    save();
  }

  /* =====================================================================
     QUIZZES AND TESTS (practice, aptitude, placement; separate from CIE)
     ===================================================================== */
  const SAMPLE_Q1 = [
    'Q: A train covers 120 km in 2 hours. Its speed in km/h?\nA) 40  B) 50  C) 60  D) 70\nAns: C\nTopic: Quant - Speed',
    'Q: A car travels at 54 km/h. What is its speed in m/s?\nA) 12  B) 15  C) 18  D) 20\nAns: B\nTopic: Quant - Speed',
    'Q: Two trains 100 m and 150 m long run towards each other at 40 km/h and 50 km/h. How many seconds do they take to cross each other?\nA) 8  B) 10  C) 12  D) 15\nAns: B\nTopic: Quant - Speed',
    'Q: What is 25% of 480?\nAns: 120\nTopic: Quant - Percentages',
    'Q: A price rises from 400 to 500. What is the percentage increase?\nA) 20%  B) 25%  C) 30%  D) 50%\nAns: B\nTopic: Quant - Percentages',
    'Q: After a 10% discount, a shirt costs 900. What was its marked price?\nA) 990  B) 1000  C) 1010  D) 1100\nAns: B\nTopic: Quant - Profit',
    'Q: Bought for 800 and sold for 1000. What is the profit percent?\nA) 20%  B) 25%  C) 30%  D) 15%\nAns: B\nTopic: Quant - Profit',
    'Q: Divide 600 in the ratio 2:3. What is the larger part?\nA) 240  B) 300  C) 360  D) 400\nAns: C\nTopic: Quant - Ratios',
    'Q: If a:b = 3:4 and b:c = 2:5, what is a:c?\nA) 3:10  B) 5:6  C) 3:5  D) 4:5\nAns: A\nTopic: Quant - Ratios',
    'Q: What is the average of 10, 20, 30, 40 and 50?\nAns: 30\nTopic: Quant - Averages',
    'Q: Find the next number: 2, 6, 12, 20, 30, ?\nA) 40  B) 42  C) 44  D) 36\nAns: B\nTopic: Reasoning - Series',
    'Q: Find the next number: 3, 9, 27, 81, ?\nAns: 243\nTopic: Reasoning - Series',
    'Q: If CAT is written as DBU, how is DOG written?\nA) EPH  B) EPG  C) FPH  D) EOH\nAns: A\nTopic: Reasoning - Coding',
    'Q: If PEN is coded as 16-5-14, how is CUP coded?\nA) 3-21-16  B) 3-20-16  C) 4-21-16  D) 3-21-15\nAns: A\nTopic: Reasoning - Coding',
    'Q: You face north, turn right, then turn right again. Which way are you facing?\nA) East  B) South  C) West  D) North\nAns: B\nTopic: Reasoning - Directions',
    'Q: A walks 3 km north and then 4 km east. How far is A from the start, in km?\nAns: 5\nTopic: Reasoning - Directions',
    'Q: Pointing at a man, Riya says, "He is the son of my mother\'s only son." How is the man related to Riya?\nA) Brother  B) Nephew  C) Son  D) Cousin\nAns: B\nTopic: Reasoning - Blood relations',
    'Q: Which words mean the same as "rapid"? (Choose all that apply)\nA) Swift  B) Slow  C) Quick  D) Dull\nAns: A, C\nTopic: Verbal - Synonyms',
    'Q: What is the opposite of "scarce"?\nA) Rare  B) Plentiful  C) Little  D) Short\nAns: B\nTopic: Verbal - Antonyms',
    'Q: Choose the correct sentence.\nA) She don\'t like tea.  B) She doesn\'t likes tea.  C) She doesn\'t like tea.  D) She not like tea.\nAns: C\nTopic: Verbal - Grammar'
  ].join('\n\n');
  const SAMPLE_Q2 = [
    'Q: A cyclist covers 36 km in 3 hours. What is the speed in km/h?\nAns: 12\nTopic: Quant - Speed',
    'Q: A man walks at 5 km/h for 6 hours. How far does he walk, in km?\nA) 25  B) 30  C) 35  D) 11\nAns: B\nTopic: Quant - Speed',
    'Q: A 200 m train crosses a pole in 10 seconds. What is its speed in km/h?\nA) 60  B) 72  C) 80  D) 90\nAns: B\nTopic: Quant - Speed',
    'Q: What is 15% of 200 plus 10% of 300?\nAns: 60\nTopic: Quant - Percentages',
    'Q: A number increased by 20% becomes 600. What is the number?\nA) 480  B) 500  C) 520  D) 720\nAns: B\nTopic: Quant - Percentages',
    'Q: A town of 10,000 grows by 10% a year. What is the population after 2 years?\nA) 12000  B) 12100  C) 11000  D) 12200\nAns: B\nTopic: Quant - Percentages',
    'Q: An item sells for 1200 at a 20% profit. What is its cost price?\nA) 960  B) 1000  C) 1020  D) 1440\nAns: B\nTopic: Quant - Profit',
    'Q: Selling at 450 gives a loss of 10%. What is the cost price?\nAns: 500\nTopic: Quant - Profit',
    'Q: The ages of A and B are in the ratio 3:5, and B is 10 years older. How old is A?\nA) 10  B) 15  C) 20  D) 25\nAns: B\nTopic: Quant - Ratios',
    'Q: Which ratios are equal to 4:6? (Choose all that apply)\nA) 2:3  B) 6:9  C) 3:2  D) 8:10\nAns: A, B\nTopic: Quant - Ratios',
    'Q: The average of 5 numbers is 20. If the number 40 is removed, what is the new average?\nA) 15  B) 16  C) 18  D) 20\nAns: A\nTopic: Quant - Averages',
    'Q: Find the next number: 1, 4, 9, 16, 25, ?\nAns: 36\nTopic: Reasoning - Series',
    'Q: Find the next group: AZ, BY, CX, ?\nA) DV  B) DW  C) EW  D) DX\nAns: B\nTopic: Reasoning - Series',
    'Q: If MANGO is written as NBOHP, how is APPLE written?\nA) BQQMF  B) BQPMF  C) BPQMF  D) AQQMF\nAns: A\nTopic: Reasoning - Coding',
    'Q: In a code, "sky is blue" is "ta pa ki" and "blue is nice" is "ki ra ta". Which word means "sky"?\nA) ta  B) pa  C) ki  D) ra\nAns: B\nTopic: Reasoning - Coding',
    'Q: The rising sun is behind you. Which direction are you facing?\nA) East  B) West  C) North  D) South\nAns: B\nTopic: Reasoning - Directions',
    'Q: A\'s father is B\'s son. How is B related to A?\nA) Father  B) Grandfather  C) Uncle  D) Brother\nAns: B\nTopic: Reasoning - Blood relations',
    'Q: Which word means the same as "abundant"?\nA) Scarce  B) Plentiful  C) Tiny  D) Weak\nAns: B\nTopic: Verbal - Synonyms',
    'Q: Which words are opposites of "ancient"? (Choose all that apply)\nA) Modern  B) Old  C) New  D) Aged\nAns: A, C\nTopic: Verbal - Antonyms',
    'Q: Fill in the blank: He has been working here ___ 2019.\nA) for  B) since  C) from  D) at\nAns: B\nTopic: Verbal - Grammar'
  ].join('\n\n');
  /* text import: "Q: ...", options "A) ...", "Ans: C" (or "A, C", or a number), "Topic: Area - Topic" */
  function parseQuestions(text) {
    const src = String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ');
    const blocks = src.split(/(?:^|\n|\s)(?=Q\s*\d*\s*[:.)]\s)/i).map(function (b) { return b.trim(); }).filter(Boolean);
    const qs = [], errs = [];
    blocks.forEach(function (b, i) {
      const n = i + 1;
      if (!/^Q\s*\d*\s*[:.)]/i.test(b)) { errs.push('Block ' + n + ' doesn\'t start with "Q:"'); return; }
      const topicM = b.match(/Topic\s*:\s*([\s\S]+?)\s*$/i);
      const noTopic = topicM ? b.slice(0, topicM.index) : b;
      const ansM = noTopic.match(/Ans(?:wer)?\s*:\s*([\s\S]+?)\s*$/i);
      const body = (ansM ? noTopic.slice(0, ansM.index) : noTopic).replace(/^Q\s*\d*\s*[:.)]\s*/i, '').trim();
      const optStart = body.search(/A\)\s*\S[\s\S]*B\)/);
      const opts = [];
      let qtext = body;
      if (optStart >= 0) {
        qtext = body.slice(0, optStart).trim();
        const re = /([A-F])\)\s*([\s\S]*?)(?=\s*[A-F]\)|$)/g, seg = body.slice(optStart); let m;
        while ((m = re.exec(seg))) { if (m[2].trim()) opts.push(m[2].trim()); if (!m[0].length) re.lastIndex++; }
      }
      if (!qtext) { errs.push('Question ' + n + ' has no text'); return; }
      if (!ansM) { errs.push('Question ' + n + ' has no "Ans:" line'); return; }
      const ans = ansM[1].trim();
      const q = { id: 'q' + n, text: qtext, topic: topicM ? topicM[1].trim() : 'General', options: opts };
      if (opts.length) {
        const letters = ans.toUpperCase().replace(/\bAND\b/g, ',').split(/[\s,;&]+/).filter(Boolean);
        const idx = letters.map(function (l) { return l.charCodeAt(0) - 65; });
        if (!idx.length || letters.some(function (l) { return l.length !== 1; }) || idx.some(function (x) { return x < 0 || x >= opts.length; })) { errs.push('Question ' + n + ': answer "' + ans + '" doesn\'t match its options'); return; }
        q.type = idx.length > 1 ? 'multi' : 'single'; q.answer = idx.length > 1 ? idx.sort() : idx[0];
      } else {
        const v = parseFloat(ans.replace(/,/g, ''));
        if (!isFinite(v) || /[a-z]/i.test(ans.replace(/,/g, ''))) { errs.push('Question ' + n + ': a number answer is needed'); return; }
        q.type = 'number'; q.answer = v;
      }
      if (!topicM) errs.push('Question ' + n + ' has no "Topic:" line (filed under General)');
      qs.push(q);
    });
    return { questions: qs, errors: errs };
  }
  function quizWindow(q) { const o = q.opensAt, close = addMinutes(o, q.settings.window), end = addMinutes(close, q.settings.duration); return { opens: o, closes: close, ends: end }; }
  function addMinutes(s, m) { const d = stDate(s); let t = stMin(s) + m, dd = d; while (t >= 1440) { t -= 1440; dd = addDays(dd, 1); } return stamp(dd, t); }
  const GEN_QUIZZES = (function () {
    const y = addDays(today(), -1);
    return [
      { id: 'qz1', title: 'Aptitude practice 1', by: 'T003', sections: ['CSE-5A', 'CSE-5B'], purpose: 'Placement training', created: stamp(addDays(today(), -4), 1000), opensAt: stamp(y, 840), settings: { duration: 25, window: 10, negative: 0.25, parts: true, results: 'after' }, questions: parseQuestions(SAMPLE_Q1).questions, gen: true },
      { id: 'qz2', title: 'Placement aptitude 2', by: 'H001', sections: ['CSE-3A', 'CSE-3B', 'CSE-5A', 'CSE-5B'], purpose: 'Practice', created: stamp(addDays(today(), -1), 1100), opensAt: stamp(today(), 480), settings: { duration: 25, window: 720, negative: 0, parts: false, results: 'submit' }, questions: parseQuestions(SAMPLE_Q2).questions, gen: true }
    ];
  })();
  function quizzes() { return GEN_QUIZZES.concat(store.quizzes); }
  function quiz(id) { return quizzes().filter(function (q) { return q.id === id; })[0] || null; }
  function quizzesFor(st) { return quizzes().filter(function (q) { return q.sections.indexOf(st.section) >= 0 && q.created <= now(); }); }
  function quizzesBy(sf) { return quizzes().filter(function (q) { return q.by === sf.id || (sf.role === 'hod' && q.sections.some(function (s) { return SEC[s] && SEC[s].dept === sf.dept; })); }); }
  function quizSections(sf) { return sf.role === 'hod' ? SECTIONS.filter(function (s) { return s.dept === sf.dept; }).map(function (s) { return s.id; }) : teacherSections(sf.id); }
  function quizState(q) { const w = quizWindow(q), n = now(); return n < w.opens ? 'upcoming' : n < w.closes ? 'open' : n < w.ends ? 'closing' : 'closed'; }
  function shuffled(q, usn) {
    const ids = q.questions.map(function (x) { return x.id; });
    const key = function (id) { return hash(usn + q.id + id); };
    if (q.settings.parts) { const part = function (id) { const x = q.questions.filter(function (y) { return y.id === id; })[0]; return x.topic.split(' - ')[0]; }; return ids.sort(function (a, b) { return part(a) < part(b) ? -1 : part(a) > part(b) ? 1 : key(a) - key(b); }); }
    return ids.sort(function (a, b) { return key(a) - key(b); });
  }
  function isRight(qq, v) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return null;
    if (qq.type === 'number') return Math.abs(parseFloat(v) - qq.answer) < 0.01;
    if (qq.type === 'multi') { const a = (v || []).slice().sort(); return a.length === qq.answer.length && a.every(function (x, i) { return x === qq.answer[i]; }); }
    return +v === qq.answer;
  }
  function grade(q, answers) {
    let right = 0, wrong = 0, skip = 0; const topics = {};
    q.questions.forEach(function (qq) {
      const r = isRight(qq, answers[qq.id]);
      const t = topics[qq.topic] || (topics[qq.topic] = { n: 0, right: 0 });
      t.n++;
      if (r === null) skip++; else if (r) { right++; t.right++; } else wrong++;
    });
    const score = Math.round((right - wrong * (q.settings.negative || 0)) * 100) / 100;
    const strong = [], weak = [];
    Object.keys(topics).forEach(function (k) { const p = topics[k].right / topics[k].n; if (p >= 0.7) strong.push(k); else if (p < 0.5) weak.push(k); });
    return { right: right, wrong: wrong, skip: skip, score: score, max: q.questions.length, topics: topics, strong: strong, weak: weak };
  }
  /* generated attempts for the sample quizzes, so the analytics have something to show */
  const HARD = { 'Reasoning - Blood relations': 0.32, 'Quant - Ratios': 0.18, 'Reasoning - Coding': 0.12, 'Verbal - Synonyms': 0.05 };
  function genAttempts(q) {
    if (!q.gen) return {};
    return cached('ga' + q.id + now(), function () {
      const out = {}, w = quizWindow(q);
      q.sections.forEach(function (sec) {
        sectionStudents(sec).forEach(function (st) {
          if (st.imported || hash(st.usn + q.id + 'take') < 0.12) return; // a few never take it
          const startMin = stMin(w.opens) + Math.floor(hash(st.usn + q.id + 's') * Math.min(q.settings.window, q.id === 'qz2' ? 300 : 10));
          const started = stamp(stDate(w.opens), startMin), done = addMinutes(started, 12 + Math.floor(hash(st.usn + q.id + 'd') * 12));
          if (done > now()) return;
          if (q.id === 'qz2' && hash(st.usn + 'qz2late') < 0.55) return; // most haven't done today's yet
          const answers = {};
          q.questions.forEach(function (qq, i) {
            const r = hash(st.usn + q.id + qq.id);
            if (r < 0.04) return;
            const p = st.skill * 0.95 + 0.08 - (HARD[qq.topic] || 0) - (i === 8 ? 0.25 : 0) - (i === 2 ? 0.2 : 0);
            const ok = hash(st.usn + q.id + qq.id + 'ok') < p;
            if (qq.type === 'number') answers[qq.id] = ok ? qq.answer : qq.answer + (r < 0.5 ? 10 : -5);
            else if (qq.type === 'multi') answers[qq.id] = ok ? qq.answer.slice() : [qq.answer[0]];
            else answers[qq.id] = ok ? qq.answer : (qq.answer + 1 + Math.floor(r * (qq.options.length - 1))) % qq.options.length;
          });
          out[st.usn] = { usn: st.usn, started: started, submitted: done, answers: answers, tabs: hash(st.usn + q.id + 'tab') < 0.15 ? 1 + Math.floor(hash(st.usn + 'tb') * 3) : 0, gen: true };
        });
      });
      return out;
    });
  }
  function attempts(q) { return Object.assign({}, genAttempts(q), store.attempts[q.id] || {}); }
  function attemptOf(q, usn) { return (store.attempts[q.id] || {})[usn] || genAttempts(q)[usn] || null; }
  function startAttempt(q, usn) {
    if (!store.attempts[q.id]) store.attempts[q.id] = {};
    if (store.attempts[q.id][usn]) return store.attempts[q.id][usn];
    const a = { usn: usn, started: now(), startReal: Date.now(), order: shuffled(q, usn), answers: {}, tabs: 0 };
    store.attempts[q.id][usn] = a; save(); return a;
  }
  function saveAnswer(q, usn, qid, v) { const a = store.attempts[q.id][usn]; if (!a || a.submitted) return false; a.answers[qid] = v; a.savedAt = Date.now(); save(); return true; }
  function noteTab(q, usn) { const a = (store.attempts[q.id] || {})[usn]; if (a && !a.submitted) { a.tabs = (a.tabs || 0) + 1; save(); } }
  function submitAttempt(q, usn, auto) { const a = store.attempts[q.id][usn]; if (!a || a.submitted) return; a.submitted = now(); a.auto = !!auto; log(usn, (auto ? 'Auto-submitted' : 'Submitted') + ' quiz "' + q.title + '"'); save(); }
  function deadlineReal(q, a) { return (a.startReal || Date.now()) + q.settings.duration * 60000; }
  function resultsVisible(q, a) { return !!(a && a.submitted) && (q.settings.results === 'submit' || now() >= quizWindow(q).ends); }
  function quizReport(q) {
    const att = attempts(q), list = Object.keys(att).map(function (u) { return att[u]; }).filter(function (a) { return a.submitted; });
    const rows = list.map(function (a) { const st = student(a.usn); return { st: st, a: a, g: grade(q, a.answers) }; }).filter(function (r) { return r.st; }).sort(function (x, y) { return y.g.score - x.g.score; });
    const topics = {}, qstats = {};
    q.questions.forEach(function (qq) { qstats[qq.id] = { q: qq, right: 0, wrong: 0, skip: 0 }; });
    rows.forEach(function (r) {
      Object.keys(r.g.topics).forEach(function (t) { const x = topics[t] || (topics[t] = { n: 0, right: 0 }); x.n += r.g.topics[t].n; x.right += r.g.topics[t].right; });
      q.questions.forEach(function (qq) { const v = isRight(qq, r.a.answers[qq.id]); if (v === null) qstats[qq.id].skip++; else if (v) qstats[qq.id].right++; else qstats[qq.id].wrong++; });
    });
    const flagged = Object.keys(qstats).map(function (k) { return qstats[k]; }).filter(function (x) { return rows.length && (x.wrong + x.skip) / rows.length > 0.5; });
    const eligible = q.sections.reduce(function (n, s) { return n + sectionStudents(s).length; }, 0);
    return { rows: rows, topics: topics, qstats: qstats, flagged: flagged, eligible: eligible, avg: rows.length ? rows.reduce(function (n, r) { return n + r.g.score; }, 0) / rows.length : null };
  }
  function createQuiz(q, by) {
    const sf = staff(by), ok = quizSections(sf);
    if (q.sections.some(function (s) { return ok.indexOf(s) < 0; })) throw new Error('You can only set quizzes for sections you teach' + (sf.role === 'hod' ? ' or in your department' : ''));
    q.id = 'qz' + Date.now(); q.by = by; q.created = now();
    store.quizzes.push(q);
    log(sf.name, 'Created quiz "' + q.title + '" (' + q.questions.length + ' questions) for ' + q.sections.map(function (s) { return SEC[s].label; }).join(', '));
    save();
  }

  /* =====================================================================
     FEES (uploaded by the Accounts office or the admin from the fee software)
     ===================================================================== */
  const FEE_HEADS = [['Tuition fee', 95000, '2026-08-20'], ['Library & lab fee', 6000, '2026-11-25'], ['Bus fee', 18000, '2026-12-05'], ['Exam fee', 3500, '2026-12-09']];
  const FEE_UPDATED = { at: stamp(addDays(today(), -1), 970), by: 'Accounts' };
  function genFees(st) {
    return FEE_HEADS.map(function (fh, i) {
      const r = hash(st.usn + 'fee' + i);
      let paid = fh[1];
      if (i === 0) paid = r < 0.08 ? Math.round(fh[1] * 0.6) : fh[1];
      if (i === 1) paid = r < 0.12 ? 0 : fh[1];
      if (i === 2) paid = r < 0.45 ? 0 : fh[1];
      if (i === 3) paid = r < 0.5 ? 0 : fh[1];
      return { head: fh[0], amount: fh[1], paid: paid, due: fh[2] };
    });
  }
  function feesOf(st) {
    if (store.fees[st.usn]) return store.fees[st.usn];
    return st.imported ? [] : genFees(st);
  }
  function feeUpdated() { return store.feeUploads.length ? store.feeUploads[store.feeUploads.length - 1] : FEE_UPDATED; }
  function feeUploads() { return store.feeUploads.slice().reverse(); }
  /* rows: [{usn, head, amount, paid, due}] -> preview of what would change */
  function previewFees(rows) {
    const out = { ok: [], unknown: [], bad: [], changes: [] };
    rows.forEach(function (r) {
      const st = student(r.usn);
      if (!st) { out.unknown.push(r); return; }
      if (!r.head || !isFinite(r.amount) || !isFinite(r.paid) || !/^\d{4}-\d{2}-\d{2}$/.test(r.due)) { out.bad.push(r); return; }
      out.ok.push(r);
      const cur = feesOf(st).filter(function (x) { return x.head.toLowerCase() === r.head.toLowerCase(); })[0];
      if (!cur || cur.paid !== r.paid || cur.amount !== r.amount || cur.due !== r.due) out.changes.push({ usn: st.usn, head: r.head, before: cur || null, after: r });
    });
    return out;
  }
  function applyFees(rows, file, by) {
    const p = previewFees(rows), changed = [];
    p.ok.forEach(function (r) {
      const st = student(r.usn), list = clone(feesOf(st));
      const i = list.findIndex(function (x) { return x.head.toLowerCase() === r.head.toLowerCase(); });
      const rec = { head: r.head, amount: r.amount, paid: r.paid, due: r.due };
      const before = i >= 0 ? list[i] : null;
      if (i >= 0) list[i] = rec; else list.push(rec);
      store.fees[st.usn] = list;
      if (!before || before.paid !== rec.paid) changed.push({ usn: st.usn, head: rec.head, paid: rec.paid - (before ? before.paid : 0) });
    });
    store.feeUploads.push({ id: 'fu' + Date.now(), at: now(), by: staff(by).name, byRole: staff(by).role, file: file, rows: p.ok.length, changed: changed });
    log(staff(by).name, 'Uploaded fees from ' + file + ': ' + p.ok.length + ' rows, ' + changed.length + ' payments recorded');
    save();
    return changed.length;
  }

  /* =====================================================================
     EXAMS: timetable (per section) + hall tickets and seats (per student)
     ===================================================================== */
  function genExamTT(sec) {
    const subs = sectionSubjects(sec), th = subs.filter(function (s) { return !s.lab; }), labs = subs.filter(function (s) { return s.lab; });
    const days = ['2026-12-21', '2026-12-22', '2026-12-23'], rows = [];
    th.forEach(function (s, i) { rows.push({ date: days[Math.floor(i / 2)] || days[2], time: i % 2 ? '11:00 – 12:00' : '9:30 – 10:30', subj: s.id }); });
    labs.forEach(function (s, i) { rows.push({ date: ['2026-12-24', '2026-12-26', '2026-12-28'][(SECTIONS.findIndex(function (x) { return x.id === sec; }) + i) % 3], time: '9:30 – 12:30', subj: s.id }); });
    const ct = classTeacherOf(sec);
    return { rows: rows, title: 'Internal Test 3', by: ct ? ct.id : 'A001', at: stamp(addDays(today(), -2), 900), version: 1, gen: true };
  }
  function examTT(sec) { return store.examTT[sec] || genExamTT(sec); }
  function genHall(st) {
    const si = SECTIONS.findIndex(function (x) { return x.id === st.section; });
    const room = 'Room ' + (201 + si * 2 + (st.roll > 15 ? 1 : 0));
    const ct = classTeacherOf(st.section);
    return { no: 'IT3-' + st.usn, room: room, seat: String.fromCharCode(65 + Math.floor(((st.roll - 1) % 15) / 5)) + '-' + (((st.roll - 1) % 5) + 1), by: ct ? ct.id : 'A001', at: stamp(addDays(today(), -2), 905), version: 1, gen: true };
  }
  function hallOf(st) { return store.hall[st.usn] || (st.imported ? null : genHall(st)); }
  function setExamTT(sec, rows, by, file) {
    const prev = examTT(sec);
    const changes = [];
    rows.forEach(function (r) { const o = prev.rows.filter(function (x) { return x.subj === r.subj; })[0]; if (!o) changes.push(SUBJ[r.subj].short + ' added on ' + fmtShort(r.date)); else if (o.date !== r.date || o.time !== r.time) changes.push(SUBJ[r.subj].short + ' moved from ' + fmtShort(o.date) + ' ' + o.time + ' to ' + fmtShort(r.date) + ' ' + r.time); });
    prev.rows.forEach(function (o) { if (!rows.some(function (r) { return r.subj === o.subj; })) changes.push(SUBJ[o.subj].short + ' removed'); });
    store.examTT[sec] = { rows: rows, title: prev.title, by: by, at: now(), version: (prev.version || 1) + 1, changes: changes, file: file || null };
    log(staff(by).name, 'Uploaded the exam timetable for ' + SEC[sec].label + (changes.length ? ' (' + changes.length + ' change' + (changes.length > 1 ? 's' : '') + ')' : ''));
    save();
    return changes;
  }
  function setHall(rows, by) {
    let n = 0;
    rows.forEach(function (r) {
      const st = student(r.usn); if (!st) return;
      const prev = hallOf(st);
      const changes = [];
      if (prev) { if (prev.room !== r.room) changes.push('room ' + prev.room + ' → ' + r.room); if (prev.seat !== r.seat) changes.push('seat ' + prev.seat + ' → ' + r.seat); if (prev.no !== r.no) changes.push('hall ticket ' + prev.no + ' → ' + r.no); }
      if (prev && !changes.length) return;
      store.hall[st.usn] = { no: r.no, room: r.room, seat: r.seat, by: by, at: now(), version: prev ? (prev.version || 1) + 1 : 1, changes: changes };
      n++;
    });
    log(staff(by).name, 'Uploaded hall tickets and seats: ' + n + ' student' + (n === 1 ? '' : 's') + ' updated');
    save();
    return n;
  }
  function canUploadExams(sf, sec) { return sf && (sf.role === 'admin' || sf.classOf === sec); }

  /* =====================================================================
     LEAVE NOTES, DOUBTS, FEEDBACK
     ===================================================================== */
  function seedRequests() {
    const L = [], D = [];
    const g = function (sec) { return GEN.filter(function (x) { return x.section === sec; }); };
    const a = g('CSE-5A'), b = g('CSE-3A'), e = g('ECE-3A');
    const at = function (dd, m) { return stamp(addDays(today(), -dd), m); };
    L.push({ id: 'lv1', usn: a[1].usn, from: addDays(today(), -9), to: addDays(today(), -8), reason: 'Fever; doctor advised rest for two days.', teacher: 'T003', photo: null, at: at(9, 1150), status: 'confirmed', decidedAt: at(8, 640) });
    L.push({ id: 'lv2', usn: a[1].usn, from: addDays(today(), 2), to: addDays(today(), 3), reason: 'Sister\'s wedding out of town. Class teacher gave permission in person.', teacher: 'T003', photo: null, at: at(0, 500), status: 'pending' });
    L.push({ id: 'lv3', usn: e[1].usn, from: addDays(today(), -4), to: addDays(today(), -4), reason: 'Representing the college at the inter-college quiz.', teacher: 'T005', photo: null, at: at(5, 1200), status: 'confirmed', decidedAt: at(4, 600) });
    const subA = sectionSubjects('CSE-5A'), subB = sectionSubjects('CSE-3A');
    const tOf = function (sid, sec) { return STAFF.filter(function (x) { return (x.role === 'teacher' || x.role === 'hod') && defaultTeaching(x.id).some(function (y) { return y.subj === sid && y.section === sec; }); })[0].id; };
    D.push({ id: 'db1', usn: a[1].usn, subj: subA[0].id, teacher: tOf(subA[0].id, 'CSE-5A'), text: 'In normalisation, why is a table with a transitive dependency not in 3NF if it is already in 2NF?', photo: null, at: at(3, 1260), status: 'answered', replies: [{ by: tOf(subA[0].id, 'CSE-5A'), at: at(2, 600), text: '2NF only removes partial dependencies on the key. 3NF also needs every non-key column to depend directly on the key, not through another non-key column. See the example on page 4 of the Module 3 notes.' }] });
    D.push({ id: 'db2', usn: a[1].usn, subj: subA[1].id, teacher: tOf(subA[1].id, 'CSE-5A'), text: 'In sliding window protocol, what decides the window size?', photo: null, at: at(0, 470), status: 'open', replies: [] });
    D.push({ id: 'db3', usn: a[3].usn, subj: subA[2].id, teacher: tOf(subA[2].id, 'CSE-5A'), text: 'Can you explain the difference between a process and a thread with an example?', photo: null, at: at(1, 1300), status: 'open', replies: [] });
    D.push({ id: 'db4', usn: b[2].usn, subj: subB[1].id, teacher: tOf(subB[1].id, 'CSE-3A'), text: 'Why does deleting from a binary search tree need the in-order successor?', photo: null, at: at(6, 1180), status: 'closed', replies: [{ by: tOf(subB[1].id, 'CSE-3A'), at: at(5, 620), text: 'When the node has two children, the in-order successor is the smallest value bigger than it, so putting it in that place keeps the tree ordered.' }] });
    D.push({ id: 'db5', usn: b[5].usn, subj: subB[0].id, teacher: tOf(subB[0].id, 'CSE-3A'), text: 'Question 4 of the Module 2 question bank: is the answer 1/2 or 1/4?', photo: null, at: at(2, 1230), status: 'answered', replies: [{ by: tOf(subB[0].id, 'CSE-3A'), at: at(1, 560), text: 'It is 1/4. The limit is taken after simplifying the numerator.' }] });
    return { leaves: L, doubts: D };
  }
  function leaves(filter) { return store.leaves.filter(filter || function () { return true; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
  function addLeave(l, usn) { l.id = 'lv' + Date.now(); l.usn = usn; l.at = now(); l.status = 'pending'; store.leaves.push(l); log(usn, 'Sent a leave note to ' + staff(l.teacher).name); save(); }
  function decideLeave(id, ok, by, note) { const l = store.leaves.filter(function (x) { return x.id === id; })[0]; if (!l) return; l.status = ok ? 'confirmed' : 'declined'; l.decidedAt = now(); l.note = note || ''; log(staff(by).name, (ok ? 'Confirmed' : 'Did not confirm') + ' a leave note from ' + student(l.usn).name); save(); }
  function doubts(filter) { return store.doubts.filter(filter || function () { return true; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
  function teachersOfSection(sec) { return STAFF.filter(function (s) { return (s.role === 'teacher' || s.role === 'hod') && teaching(s.id).some(function (x) { return x.section === sec; }); }); }
  function addDoubt(d, usn) {
    const st = student(usn);
    if (!teachersOfSection(st.section).some(function (t) { return t.id === d.teacher; })) throw new Error('Doubts go only to teachers of your own section');
    d.id = 'db' + Date.now(); d.usn = usn; d.at = now(); d.status = 'open'; d.replies = [];
    store.doubts.push(d); log(usn, 'Asked ' + staff(d.teacher).name + ' a doubt in ' + SUBJ[d.subj].short); save();
  }
  function replyDoubt(id, text, status, by) { const d = store.doubts.filter(function (x) { return x.id === id; })[0]; if (!d) return; if (text) d.replies.push({ by: by, at: now(), text: text }); if (status) d.status = status; d.updated = now(); save(); }
  /* feedback: one anonymous response per teacher per semester; the HOD opens and closes the window */
  const FB_QS = ['Explains topics clearly', 'Teaching pace', 'Helps with doubts', 'Overall'];
  function genFeedback() {
    const out = [];
    STAFF.filter(function (s) { return s.role === 'teacher' || s.role === 'hod'; }).forEach(function (t) {
      const q = 3.3 + hash(t.id + 'q') * 1.4;
      defaultTeaching(t.id).forEach(function (x) {
        const n = 8 + Math.floor(hash(t.id + x.section + x.subj) * 10);
        for (let i = 0; i < n; i++) out.push({ tid: t.id, section: x.section, r: FB_QS.map(function (_, j) { return Math.max(1, Math.min(5, Math.round(q + (hash(t.id + x.section + i + j) - 0.5) * 2.2))); }), comment: i % 5 === 0 ? ['More solved examples in class would help.', 'Very clear explanations.', 'Please slow down a little in the derivations.', 'Notes on the app are really useful.', 'Doubt sessions before tests helped a lot.'][Math.floor(hash(t.id + i) * 5)] : '', gen: true });
      });
    });
    return out;
  }
  const GEN_FB = genFeedback();
  function fbWindow(dept) { return store.fbWindow[dept] || { open: true, by: dept === 'CSE' ? 'H001' : 'H002', at: stamp(addDays(today(), -5), 600) }; }
  function setFbWindow(dept, open, by) { store.fbWindow[dept] = { open: open, by: by, at: now() }; log(staff(by).name, (open ? 'Opened' : 'Closed') + ' the feedback window for ' + dept); save(); }
  function fbResponses(tid) { return GEN_FB.concat(store.fbResp).filter(function (r) { return !tid || r.tid === tid; }); }
  function fbDone(usn, tid) { return !!((store.fbDone[usn] || {})[tid]); }
  function submitFeedback(usn, tid, ratings, comment) {
    const st = student(usn);
    if (!fbWindow(st.dept).open) throw new Error('The feedback window is closed');
    if (fbDone(usn, tid)) throw new Error('Already submitted for this teacher');
    // stored apart from who sent it, so responses stay anonymous
    store.fbResp.push({ tid: tid, section: st.section, r: ratings, comment: comment || '' });
    if (!store.fbDone[usn]) store.fbDone[usn] = {};
    store.fbDone[usn][tid] = 1;
    save();
  }
  function fbSummary(tid) {
    const rs = fbResponses(tid), n = rs.length;
    return { n: n, avg: FB_QS.map(function (_, j) { return n ? rs.reduce(function (a, r) { return a + r.r[j]; }, 0) / n : null; }), comments: rs.filter(function (r) { return r.comment; }).map(function (r) { return r.comment; }) };
  }

  /* =====================================================================
     STAFF INBOX: doubts, leave notes, flags, in one place
     ===================================================================== */
  function staffInbox(sf, role) {
    return cached('si' + sf.id + role + now(), function () {
      const items = [];
      if (role === 'teacher' || role === 'hod') {
        doubts(function (d) { return d.teacher === sf.id; }).forEach(function (d) { const st = student(d.usn); items.push({ id: 'sd-' + d.id + '-' + d.replies.length + d.status, kind: 'doubt', ref: d.id, title: 'Doubt from ' + st.name + ' · ' + SUBJ[d.subj].short, body: d.text, at: d.at, status: d.status }); });
        leaves(function (l) { return l.teacher === sf.id; }).forEach(function (l) { const st = student(l.usn); items.push({ id: 'sl-' + l.id + l.status, kind: 'leave', ref: l.id, title: 'Leave note from ' + st.name, body: fmtShort(l.from) + (l.to !== l.from ? ' – ' + fmtShort(l.to) : '') + ': ' + l.reason, at: l.at, status: l.status }); });
        flagsVisible(sf, role).forEach(function (f) { const st = student(f.usn); items.push({ id: 'sf-' + f.id + f.updates.length, kind: 'flag', ref: f.id, title: 'Flag from mentor: ' + st.name, body: f.text, at: f.updates.length ? f.updates[f.updates.length - 1].at : f.at, status: f.status }); });
        if (role === 'teacher') { const w = fbWindow(sf.dept); if (w.open) items.push({ id: 'fb-' + sf.dept + w.at, kind: 'feedback', title: 'Student feedback is open', body: 'Opened by ' + staff(w.by).name + '. You will see a summary once responses come in.', at: w.at }); }
      }
      if (role === 'mentor') flagsVisible(sf, 'mentor').forEach(function (f) { f.updates.forEach(function (u, i) { if (u.by !== sf.id) items.push({ id: 'mf-' + f.id + i, kind: 'flag', ref: f.id, title: (staff(u.by) ? staff(u.by).name : u.by) + ' ' + (u.status === 'resolved' ? 'resolved' : u.status === 'ack' ? 'acknowledged' : 'replied to') + ' your flag on ' + student(f.usn).name, body: u.text || '', at: u.at, status: f.status }); }); });
      return items.filter(function (i) { return i.at <= now(); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    });
  }

  /* ---------- admin: break times, calendar, imports ---------- */
  function batches() { return store.batches; }
  function setEndBatch(day, min, by) {
    const b = (store.batches[day] || []).filter(function (x) { return x < 900; });
    if (min) b.push(min);
    store.batches[day] = b;
    log(by, 'Set the end-of-day batch for ' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day] + ' to ' + (min ? clock(min) + (min >= 720 ? ' PM' : ' AM') : 'none'));
    save();
  }
  function setDay(date, type, label, by) {
    if (type) store.calendar[date] = { type: type, label: label }; else delete store.calendar[date];
    const txt = type ? (TYPES[type].kind === 'off' ? 'No classes on ' + fmtShort(date) : fmtShort(date) + ': ' + (label || TYPES[type].label)) : fmtShort(date) + ' is a regular class day again';
    store.calNews.push({ id: 'c' + Date.now(), title: txt, body: label || (type ? TYPES[type].label : 'Calendar updated'), at: now(), by: staff(by) ? staff(by).name : by });
    log(staff(by) ? staff(by).name : by, 'Calendar: ' + txt);
    save();
  }
  function importStudents(rows, who) {
    rows.forEach(function (r) { r.imported = true; r.base = 1; r.skill = 0.7; });
    const by = {}; store.imported.forEach(function (s) { by[s.usn] = s; });
    rows.forEach(function (r) { by[r.usn] = r; });
    store.imported = Object.keys(by).map(function (k) { return by[k]; });
    log(who, 'Imported ' + rows.length + ' student records');
    save();
  }

  /* ---------- timetable changes: HOD submits, Principal approves ---------- */
  function submitTimetable(sec, grid, from, who) {
    store.timetables.push({ id: 'tt' + Date.now(), section: sec, grid: grid, from: from, status: 'pending', by: who, at: now() });
    log(who, 'Sent a new timetable for ' + SEC[sec].label + ' (from ' + fmtShort(from) + ') for approval');
    save();
  }
  function decideTimetable(id, ok, who) {
    store.timetables.forEach(function (t) { if (t.id === id) { t.status = ok ? 'approved' : 'rejected'; t.decidedBy = who; t.decidedAt = now(); } });
    log(who, (ok ? 'Approved' : 'Sent back') + ' a timetable');
    save();
  }

  /* ---------- summaries for heatmaps ---------- */
  function summary(list, sid) {
    let H = 0, A = 0, below = 0, n = 0;
    list.forEach(function (st) {
      const t = tallyStudent(st), p = sid ? t.per[sid] : t;
      if (!p || !p.held) return;
      n++; H += p.held; A += p.att; if (p.att / p.held * 100 < MIN) below++;
    });
    return { pct: H ? A / H * 100 : null, below: below, n: n };
  }
  function sectionSummary(sec, sid) { return cached('sum' + sec + sid, function () { return summary(sectionStudents(sec), sid); }); }
  function groupSummary(dept, sem) { return cached('g' + dept + sem, function () { return summary(students().filter(function (s) { return (!dept || s.dept === dept) && (!sem || s.sem === sem) && SEC[s.section]; })); }); }

  /* ---------- walkthrough + misc ---------- */
  function walkDone(user) { return !!store.walk[user]; }
  function setWalkDone(user) { store.walk[user] = now(); save(); }
  function audit() { return store.audit; }
  function reset() { store = blank(); bust(); seedOnce(); save(); }

  /* ---------- tiny PDF writer for the sample files ---------- */
  function makePDF(title, lines) {
    const escp = function (s) { return String(s).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '-'); };
    let y = 780; const ops = ['BT /F2 20 Tf 56 ' + y + ' Td (' + escp(title) + ') Tj ET'];
    y -= 34;
    lines.forEach(function (l, i) { ops.push('BT /F1 ' + (i === 0 ? 12 : 11) + ' Tf 56 ' + y + ' Td (' + escp(l) + ') Tj ET'); y -= i === 0 ? 26 : 17; });
    const content = ops.join('\n');
    const objs = ['', '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [5 0 R] /Count 1 >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 6 0 R >>', '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'];
    let out = '%PDF-1.4\n'; const off = [];
    for (let i = 1; i < objs.length; i++) { off[i] = out.length; out += i + ' 0 obj\n' + objs[i] + '\nendobj\n'; }
    const xr = out.length;
    out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (let i = 1; i < objs.length; i++) out += ('0000000000' + off[i]).slice(-10) + ' 00000 n \n';
    out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return new Blob([bytes], { type: 'application/pdf' });
  }
  function sampleFile(f) {
    const s = SUBJ[f.subj];
    const kind = { notes: 'Lecture notes', qb: 'Question bank', assignment: 'Assignment', project: 'Project brief' }[f.kind] || 'File';
    const lines = [s.short + ' - ' + s.name + '  |  ' + kind + (f.module ? ', Module ' + f.module : ''), 'Demo Institute of Technology  -  sample file for the Present demo.', 'This file was generated for the demo. Real files are uploaded by teachers.', ''];
    if (f.kind === 'qb') for (let i = 1; i <= 8; i++) lines.push(i + '. Sample question ' + i + ' on module ' + f.module + ' (' + (i % 2 ? 6 : 10) + ' marks)');
    else if (f.kind === 'assignment' || f.kind === 'project') { lines.push('Due: ' + (f.due ? fmtShort(f.due) : '-')); lines.push('Submit to your teacher as instructed in class.'); for (let i = 1; i <= 4; i++) lines.push('Task ' + i + ': sample task text.'); }
    else for (let i = 1; i <= 10; i++) lines.push('Topic ' + f.module + '.' + i + ': sample heading and summary text.');
    return makePDF(f.title, lines);
  }
  function sampleAttachment(name, a) { return makePDF(name.replace(/\.pdf$/, ''), [a.title, 'Demo Institute of Technology  -  sample attachment for the Present demo.', '', a.body.slice(0, 90), a.body.slice(90, 180)]); }

  return {
    MIN: MIN, COLLEGE: COLLEGE, DEMO_PIN: DEMO_PIN, DEPTS: DEPTS, SEMS: SEMS, SECTIONS: SECTIONS, SEC: SEC, SUBJECTS: SUBJECTS, SUBJ: SUBJ, PERIODS: PERIODS, PER: PER, STAFF: STAFF, GRADES: GRADES, SEE_PASS: SEE_PASS, MARK_FIELDS: MARK_FIELDS, HIST_START: HIST_START,
    makePDF: makePDF, money: money, hash: hash, hhmm: hhmm, toMin: toMin, stamp: stamp, stDate: stDate, stMin: stMin, clock: clock, fmtShort: fmtShort,
    today: today, now: now, nowMin: nowMin, setClock: setClock, reload: load,
    students: students, student: student, sectionStudents: sectionStudents, sectionSubjects: sectionSubjects, staff: staff,
    dayInfo: dayInfo, isClassDay: isClassDay, nextClassDay: nextClassDay, classesOn: classesOn, ttFor: ttFor,
    batchesFor: batchesFor, lastBatch: lastBatch, deliveryFor: deliveryFor, nextBatchAfter: nextBatchAfter, batches: batches, setEndBatch: setEndBatch, setDay: setDay,
    presentAt: presentAt, isExcused: isExcused, nextTest: nextTest, TESTS: TESTS, editRecords: editRecords, absencesOf: absencesOf, pardon: pardon, pardons: pardons, sessionVersions: sessionVersions, tallyStudent: tallyStudent, budget: budget, weeklyPct: weeklyPct,
    teaching: teaching, teachingConfirmed: teachingConfirmed, setTeaching: setTeaching, defaultTeaching: defaultTeaching, teaches: teaches, teacherSections: teacherSections, teachersOf: teachersOf,
    sessionsFor: sessionsFor, findSession: findSession, canCorrect: canCorrect, saveSession: saveSession,
    marksOf: marksOf, saveMarks: saveMarks, gradeOf: gradeOf, prevSems: prevSems,
    allFiles: allFiles, filesFor: filesFor, file: file, saveFile: saveFile, markSubjectSeen: markSubjectSeen, subjectSeen: subjectSeen, setOffline: setOffline, isOffline: isOffline, sampleFile: sampleFile, sampleAttachment: sampleAttachment,
    anns: anns, annFor: annFor, allAnnsBy: allAnnsBy, audienceSections: audienceSections, allowedSections: allowedSections, postAnn: postAnn, audienceSize: audienceSize, seenCount: seenCount, markSeen: markSeen,
    inboxFor: inboxFor, pendingAbsences: pendingAbsences, isRead: isRead, markRead: markRead, wasPushed: wasPushed, markPushed: markPushed, muted: muted, setMute: setMute,
    account: account, lockState: lockState, tryPin: tryPin, claim: claim, resetPin: resetPin, staffLogin: staffLogin,
    importStudents: importStudents, submitTimetable: submitTimetable, decideTimetable: decideTimetable, timetables: function () { return store.timetables; },
    menteesOf: menteesOf, mentorFor: mentorFor, classTeacherOf: classTeacherOf, hodOf: hodOf, FLAG_CATS: FLAG_CATS, mnotes: mnotes, addMNote: addMNote, flagsAll: flagsAll, flagsFor: flagsFor, flagsVisible: flagsVisible, addFlag: addFlag, updateFlag: updateFlag,
    SAMPLE_Q1: SAMPLE_Q1, parseQuestions: parseQuestions, quizzes: quizzes, quiz: quiz, quizzesFor: quizzesFor, quizzesBy: quizzesBy, quizSections: quizSections, quizWindow: quizWindow, quizState: quizState, attempts: attempts, attemptOf: attemptOf, startAttempt: startAttempt, saveAnswer: saveAnswer, noteTab: noteTab, submitAttempt: submitAttempt, deadlineReal: deadlineReal, resultsVisible: resultsVisible, grade: grade, isRight: isRight, quizReport: quizReport, createQuiz: createQuiz, addMinutes: addMinutes,
    FEE_HEADS: FEE_HEADS, feesOf: feesOf, feeUpdated: feeUpdated, feeUploads: feeUploads, previewFees: previewFees, applyFees: applyFees,
    examTT: examTT, hallOf: hallOf, setExamTT: setExamTT, setHall: setHall, canUploadExams: canUploadExams,
    leaves: leaves, addLeave: addLeave, decideLeave: decideLeave, doubts: doubts, addDoubt: addDoubt, replyDoubt: replyDoubt, teachersOfSection: teachersOfSection,
    FB_QS: FB_QS, fbWindow: fbWindow, setFbWindow: setFbWindow, fbDone: fbDone, submitFeedback: submitFeedback, fbSummary: fbSummary, fbResponses: fbResponses, staffInbox: staffInbox,
    sectionSummary: sectionSummary, groupSummary: groupSummary, walkDone: walkDone, setWalkDone: setWalkDone, audit: audit, reset: reset
  };
})();
