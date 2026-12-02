/* =====================================================================
   Present demo, part 2: student and parent screens (same data; the
   parent sees the student's name at the top).
   ===================================================================== */
function viewer() { return meObj(); }
function parentBar() { const st = viewer(); return ME.role === 'parent' ? '<div class="parent-bar">' + ic('heart', 15) + '<span>Viewing as parent of <b>' + h(st.name) + '</b> · ' + st.usn + ' · ' + secLabel(st.section) + '</span></div>' : ''; }
function studentRows(st) {
  const t = DB.tallyStudent(st);
  return DB.sectionSubjects(st.section).map(function (s) {
    const p = t.per[s.id];
    const pct = p.held ? p.att / p.held * 100 : null;
    const bud = DB.budget(p.att, p.held, p.rem);
    return { s: s, held: p.held, att: p.att, rem: p.rem, pct: pct, bud: bud, need: needToReach(p.att, p.held, MINP), skip: canSkip(p.att, p.held, MINP), st: statusFor(pct, bud) };
  });
}
function greeting() { const m = DB.nowMin(); return m < 720 ? 'Good morning' : (m < 1020 ? 'Good afternoon' : 'Good evening'); }

/* ---------- Home ---------- */
function sHome() {
  const st = viewer(), t = DB.tallyStudent(st), rows = studentRows(st);
  const totBud = DB.budget(t.att, t.held, t.rem);
  const C = 2 * Math.PI * 70, off = C * (1 - Math.min(100, t.pct || 0) / 100);
  const worst = rows.filter(function (r) { return r.st === 'below'; });
  const par = ME.role === 'parent';
  let line;
  if (worst.length) line = 'Heads up: ' + worst.map(function (r) { return r.s.short; }).join(', ') + (worst.length === 1 ? ' is' : ' are') + ' below ' + MINP + '%. The runway shows how to fix it.';
  else if (totBud > 10) line = (par ? firstName(st.name) + ' is' : 'You are') + ' comfortably above ' + MINP + '% in every subject.';
  else line = (par ? firstName(st.name) + ' is' : 'You are') + ' above ' + MINP + '% everywhere, but some runways are short.';
  const hero = '<section class="hero"><div class="ring" role="img" aria-label="Overall attendance ' + pctTxt(t.pct) + '">' +
    '<svg viewBox="0 0 168 168"><circle class="trk" cx="84" cy="84" r="70" fill="none" stroke-width="14"/>' +
    '<circle class="val" cx="84" cy="84" r="70" fill="none" stroke-width="14" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-ring="' + off.toFixed(1) + '"/>' +
    '<circle class="thr" cx="84" cy="84" r="70" fill="none" stroke-width="18" stroke-dasharray="2 ' + (C - 2).toFixed(1) + '" stroke-dashoffset="' + (-(MINP / 100 * C)).toFixed(1) + '"/></svg>' +
    '<div class="c"><b class="num">' + (t.pct === null ? '–' : t.pct.toFixed(1)) + '<small style="font-size:20px">%</small></b><span>overall · min ' + MINP + '%</span></div></div>' +
    '<div style="position:relative;z-index:1"><p>' + greeting() + ',</p><h1>' + h(par ? 'Parent of ' + firstName(st.name) : firstName(st.name)) + '</h1><p style="margin-top:6px;max-width:520px">' + h(line) + '</p>' +
    '<div class="chips"><span class="chip"><b>' + t.att + '</b> of ' + t.held + ' classes attended</span><span class="chip"><b>' + Math.max(0, totBud) + '</b> classes to spare before ' + h(DB.nextTest().label) + '</span><span class="chip">' + h(st.usn) + ' · ' + secLabel(st.section) + '</span></div></div></section>';
  // what's new strip
  const ib = DB.inboxFor(st), k = userKey();
  const pinned = ib.filter(function (i) { return i.pinned; }).slice(0, 2);
  const due = DB.allFiles().filter(function (f) { return f.due && f.sections.indexOf(st.section) >= 0 && f.due >= DB.today() && f.due <= addDays(DB.today(), 7); }).sort(function (a, b) { return a.due < b.due ? -1 : 1; }).slice(0, 4);
  const unread = ib.filter(function (i) { return !DB.isRead(k, i.id); });
  const side = '<section class="card"><div class="card-h"><h2>What\'s new</h2><span class="sp"></span><a class="btn sm ghost" href="#/' + ME.role + '/inbox">' + ic('bell', 14) + unread.length + ' unread</a></div>' +
    pinned.map(function (i) { return '<button class="mini-item" data-act="ib-open" data-id="' + h(i.id) + '">' + ic('pin', 14) + '<span><b>' + h(i.title) + '</b><span class="small faint">' + h(i.from) + ' · ' + stWhen(i.delivered) + '</span></span></button>'; }).join('') +
    (due.length ? '<div class="mini-h">Due this week</div>' + due.map(function (f) { return '<a class="mini-item" href="#/' + ME.role + '/subjects/' + f.subj + '/' + f.id + '"><span class="dot" style="background:' + sc(f.subj) + '"></span><span><b>' + h(SUBJ[f.subj].short + ' · ' + f.title) + '</b><span class="small ' + (f.due === DB.today() ? 'bad-t' : 'faint') + '">Due ' + (f.due === DB.today() ? 'today' : f.due === addDays(DB.today(), 1) ? 'tomorrow' : DB.fmtShort(f.due)) + '</span></span></a>'; }).join('') : '') +
    unread.filter(function (i) { return !i.pinned && i.cat !== 'assignments'; }).slice(0, 3).map(function (i) { return '<button class="mini-item" data-act="ib-open" data-id="' + h(i.id) + '">' + ic(CATS[i.cat][1], 14) + '<span><b>' + h(i.title) + '</b><span class="small faint">Delivered ' + stWhen(i.delivered) + '</span></span></button>'; }).join('') + '</section>';
  return parentBar() + '<div class="stack">' + hero + quickActions(st, t) + '<div class="grid g-home"><div class="ga">' + todayCard(st) + '</div><div class="gb">' + runwayCard(rows) + '</div><div class="gc">' + side + '</div></div></div>';
}
/* one-tap shortcuts to everything, sized for thumbs */
function quickActions(st, t) {
  const qOpen = navBadge('quizzes'), fDue = navBadge('fees');
  const tt = DB.examTT(st.section), next = tt.rows.map(function (r) { return r.date; }).sort().filter(function (d) { return d >= DB.today(); })[0];
  const w = DB.fbWindow(st.dept), fbLeft = w.open && ME.role === 'student' ? DB.teachersOfSection(st.section).filter(function (x) { return !DB.fbDone(st.usn, x.id); }).length : 0;
  const nt = DB.nextTest();
  const tiles = [
    ['attendance', 'check', 'Attendance', pctTxt(t.pct) + ' · counted to ' + DB.fmtShort(nt.date)],
    ['marks', 'star', 'Marks', 'IA tests, CIE'],
    ['quizzes', 'quiz', 'Quizzes', qOpen ? qOpen + ' open now' : 'Results & practice', qOpen],
    ['exams', 'file', 'Exams', next ? 'Next: ' + DB.fmtShort(next) : 'Hall ticket'],
    ['fees', 'wallet', 'Fees', fDue ? fDue + ' due soon' : 'Paid & pending', fDue],
    ['requests', 'pen', 'Leave & doubts', 'Ask a teacher'],
    ['feedback', 'heart', 'Feedback', fbLeft ? fbLeft + ' to give' : (w.open ? 'All sent' : 'Window closed'), fbLeft],
    ['calendar', 'cal', 'Timetable', 'Calendar & classes']
  ];
  return '<nav class="quick" aria-label="Shortcuts">' + tiles.map(function (x) { return '<a class="qa" href="#/' + ME.role + '/' + x[0] + '"><span class="qa-ic">' + ic(x[1], 20) + (x[4] ? '<i class="mn-dot">' + x[4] + '</i>' : '') + '</span><b>' + x[2] + '</b><span>' + h(x[3]) + '</span></a>'; }).join('') + '</nav>';
}
function todayCard(st) {
  const d = DB.today(), info = DB.dayInfo(d), cls = DB.classesOn(st.section, d), now = DB.nowMin();
  let body = '';
  if (!cls.length) {
    const nx = DB.nextClassDay(d);
    body = '<div class="empty"><b>' + h(info.label || 'No classes') + '</b>No classes today. Next class day: ' + fmtDate(nx) + '.</div>';
  } else {
    body = '<div class="tl">' + cls.map(function (c) {
      const p = c.period, state = now >= p.end ? 'past' : (now >= p.start ? 'now' : '');
      let right = '';
      if (c.subj) {
        const pr = DB.presentAt(st, d, c);
        right = pr === true ? '<span class="pill ok">' + ic('check') + 'Present</span>' : pr === false ? (DB.isExcused(st.usn, d, c.pid) ? '<span class="pill">Excused</span>' : '<span class="pill below">' + ic('x') + 'Absent</span>') : (state ? '<span class="pill">Not taken yet</span>' : '<span class="faint small">' + hm(p.start) + '</span>');
      }
      return '<div class="tl-it ' + state + (c.subj ? '' : ' free') + '"><span class="t">P' + p.label + '</span><span class="s">' + (c.subj ? '<span class="dot" style="background:' + sc(c.subj) + '"></span>' + h(SUBJ[c.subj].short) + (SUBJ[c.subj].lab ? ' <small>lab</small>' : '') : (c.free === 'LIB' ? 'Library' : 'Free period')) + '</span>' + right + '</div>' + (p.brk && cls[cls.length - 1] !== c ? '<div class="tl-brk">' + h(p.brk) + '</div>' : '');
    }).join('') + '</div>';
    const last = cls[cls.length - 1].period.end;
    body += '<p class="small faint" style="margin-top:6px">' + ic('clock', 13) + ' ' + (now < cls[0].period.start ? 'Classes start at ' + hm(cls[0].period.start) : now >= last ? 'Done for the day' : 'Now: ' + hm(now)) + '. Try other times with the clock at the top.</p>';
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
    for (let i = 0; i < n; i++) tiles += '<i class="' + (i < red ? 'must' : (i < red + green ? 'free' : 'att')) + '" style="animation-delay:' + (i * 18) + 'ms"></i>';
    if (!n) tiles = '<span class="small faint" style="position:relative;margin:auto">No classes left</span>';
    const planeAt = n ? ((red + green) / n * 100) : 0;
    const best = (r.att + r.rem) / ((r.held + r.rem) || 1) * 100;
    const say = r.bud < 0 ? '<b>' + Math.floor(best) + '%</b><span>best possible, attend all</span>' : '<b>' + r.bud + '</b><span>can miss, of ' + r.rem + ' left</span>';
    const tip = r.s.short + ': ' + r.att + '/' + r.held + ' attended (' + pctTxt(r.pct) + '). ' + (r.st === 'below' ? 'Attend the next ' + r.need + ' in a row to get back to ' + MINP + '%.' : 'Could skip the next ' + r.skip + ' and still be at ' + MINP + '% right now.');
    return '<div class="rw ' + r.st + '" data-tip="' + h(tip) + '"><div class="nm"><span class="dot" style="background:' + sc(r.s.id) + '"></span><span>' + h(r.s.short) + '<small>' + pctTxt(r.pct) + '</small></span></div>' +
      '<div class="strip" aria-hidden="true">' + tiles + (n ? '<span data-plane="calc(' + planeAt.toFixed(1) + '% + 4px)" style="position:absolute;left:4px;top:0;bottom:0;width:0;transition:left 1.2s cubic-bezier(.2,.8,.2,1)">' + PLANE + '</span>' : '') + '</div>' +
      '<div class="say">' + say + '</div></div>';
  }).join('');
  const nt = DB.nextTest();
  return '<section class="card"><div class="card-h"><h2>Bunk runway</h2><span class="sp"></span><span class="small muted">to stay at ' + MINP + '% up to ' + h(nt.label) + ' (' + DB.fmtShort(nt.date) + ')</span></div>' +
    '<div class="legend" style="margin-bottom:12px"><span><i class="dot" style="background:var(--good)"></i>can miss</span><span><i class="dot" style="background:var(--bad)"></i>must attend first</span><span><i class="dot" style="background:var(--line-2)"></i>rest of the semester</span></div>' +
    '<div class="runways">' + list + '</div><p class="small faint" style="margin-top:10px">Attendance is checked up to each internal test. Each tile is one class left before ' + h(nt.label) + '. Tap a subject for details.</p></section>';
}

/* ---------- Subjects (library) ---------- */
const KIND = { notes: ['Notes', 'file'], qb: ['Question bank', 'list'], assignment: ['Assignment', 'pen'], project: ['Project', 'star'] };
function fileRow(f, user, st) {
  const isNew = (f.updated || f.created) > DB.subjectSeen(user, f.subj);
  const off = DB.isOffline(user, f.id);
  const due = f.due ? (f.due < DB.today() ? 'Was due ' + DB.fmtShort(f.due) : f.due === DB.today() ? '<b class="bad-t">Due today</b>' : f.due === addDays(DB.today(), 1) ? '<b class="warn-t">Due tomorrow</b>' : 'Due ' + DB.fmtShort(f.due)) : '';
  return '<div class="file" id="f-' + h(f.id) + '"><span class="file-ic k-' + f.kind + '">' + ic(KIND[f.kind][1], 18) + '</span>' +
    '<span class="file-main"><b>' + h(f.title) + (isNew ? ' <span class="newtag">New</span>' : '') + (f.version > 1 ? ' <span class="pill sm">v' + f.version + '</span>' : '') + '</b>' +
    '<span class="small faint">' + h(DB.staff(f.by) ? DB.staff(f.by).name : 'Teacher') + ' · ' + stWhen(f.updated || f.created) + ' · ' + kb(f.size || 120) + (due ? ' · ' + due : '') + '</span>' + (f.note ? '<span class="small">' + h(f.note) + '</span>' : '') + '</span>' +
    '<span class="file-act"><button class="btn sm" data-act="file-open" data-id="' + h(f.id) + '">Open</button>' +
    '<button class="btn sm icon ' + (off ? 'saved' : 'ghost') + '" data-act="file-offline" data-id="' + h(f.id) + '" aria-pressed="' + off + '" aria-label="' + (off ? 'Saved for offline. Tap to remove' : 'Save for offline reading') + '" title="' + (off ? 'Saved offline' : 'Save offline') + '">' + ic(off ? 'check' : 'cloud', 15) + '</button></span></div>';
}
function sSubjects(R) {
  const st = viewer(), user = userKey();
  const subs = DB.sectionSubjects(st.section);
  const sid = R.arg ? R.arg.split('/')[0] : '';
  if (sid && SUBJ[sid]) return parentBar() + subjectPage(st, sid, user);
  const q = UI.subjQ.trim().toLowerCase();
  const all = DB.allFiles().filter(function (f) { return f.sections.indexOf(st.section) >= 0; });
  const results = q ? all.filter(function (f) { return (SUBJ[f.subj].short + ' ' + SUBJ[f.subj].name + ' ' + f.title + ' ' + (f.module ? 'module ' + f.module : '') + ' ' + KIND[f.kind][0]).toLowerCase().indexOf(q) >= 0; }) : [];
  const cards = subs.map(function (s) {
    const fs = all.filter(function (f) { return f.subj === s.id; });
    const nw = fs.filter(function (f) { return (f.updated || f.created) > DB.subjectSeen(user, s.id); }).length;
    const due = fs.filter(function (f) { return f.due && f.due >= DB.today(); }).length;
    return '<a class="subj-card" href="#/' + ME.role + '/subjects/' + s.id + '" style="--c:' + sc(s.id) + '"><span class="subj-top"><b>' + h(s.short) + '</b>' + (nw ? '<span class="newtag">' + nw + ' new</span>' : '') + '</span><span class="subj-name">' + h(s.name) + '</span>' +
      '<span class="subj-meta">' + fs.filter(function (f) { return f.kind === 'notes' || f.kind === 'qb'; }).length + ' notes & QBs · ' + fs.filter(function (f) { return f.kind === 'assignment' || f.kind === 'project'; }).length + ' assignments & projects' + (due ? ' · <b>' + due + ' due</b>' : '') + '</span></a>';
  }).join('');
  return parentBar() + '<div class="page-h"><div><h1>Subjects</h1><p>Notes and question banks for every module, plus assignments and projects. Everything for a subject in one place.</p></div></div>' +
    '<div class="search"><span>' + ic('search') + '</span><input class="in" type="search" placeholder="Search all subjects, e.g. “DBMS module 3” or “question bank”" value="' + h(UI.subjQ) + '" data-act="subj-search" aria-label="Search files"></div>' +
    (q ? '<section class="card" style="margin-top:14px"><div class="card-h"><h2>' + results.length + ' result' + (results.length === 1 ? '' : 's') + '</h2></div>' + (results.length ? results.map(function (f) { return '<div class="res-subj"><span class="dot" style="background:' + sc(f.subj) + '"></span>' + h(SUBJ[f.subj].short) + '</div>' + fileRow(f, user, st); }).join('') : '<div class="empty"><b>No files match</b>Try a subject name or “module 2”.</div>') + '</section>'
      : '<div class="subj-grid">' + cards + '</div>' + offlineCard(st, user));
}
function offlineCard(st, user) {
  const saved = DB.allFiles().filter(function (f) { return f.sections.indexOf(st.section) >= 0 && DB.isOffline(user, f.id); });
  return '<section class="card" style="margin-top:16px"><div class="card-h"><h2>' + ic('cloud', 18) + ' Saved for offline</h2><span class="sp"></span><span class="small muted">' + saved.length + ' file' + (saved.length === 1 ? '' : 's') + '</span></div>' +
    (saved.length ? saved.map(function (f) { return fileRow(f, user, st); }).join('') : '<p class="small faint">Tap the cloud button on any file to keep a copy on this phone for reading without internet.</p>') + '</section>';
}
function subjectPage(st, sid, user) {
  const s = SUBJ[sid], fs = DB.filesFor(st.section, sid).sort(function (a, b) { return (a.updated || a.created) < (b.updated || b.created) ? 1 : -1; });
  const seenBefore = DB.subjectSeen(user, sid);
  setTimeout(function () { DB.markSubjectSeen(user, sid); }, 1500); // "New" badges clear once you have looked
  const teachers = DB.teachersOf(sid, st.section).map(function (t) { return t.name; }).join(', ');
  let mods = '';
  for (let m = 1; m <= 5; m++) {
    const list = fs.filter(function (f) { return f.module === m; }).sort(function (a, b) { return a.kind < b.kind ? -1 : 1; });
    const nw = list.filter(function (f) { return (f.updated || f.created) > seenBefore; }).length;
    mods += '<details class="mod" ' + (nw || m === 1 ? 'open' : '') + '><summary><span class="mod-n">' + m + '</span><b>Module ' + m + '</b>' + (nw ? '<span class="newtag">' + nw + ' new</span>' : '') + '<span class="sp"></span><span class="small faint">' + (list.length ? list.length + ' file' + (list.length > 1 ? 's' : '') : 'Nothing yet') + '</span></summary>' +
      (list.length ? list.map(function (f) { return fileRow(f, user, st); }).join('') : '<p class="small faint" style="padding:8px 4px">Your teacher hasn\'t posted anything for this module yet.</p>') + '</details>';
  }
  const asg = fs.filter(function (f) { return f.kind === 'assignment'; }), prj = fs.filter(function (f) { return f.kind === 'project'; });
  return '<div class="page-h"><div><a href="#/' + ME.role + '/subjects" class="small">' + ic('left', 13) + ' All subjects</a><h1 class="row" style="gap:10px"><span class="dot" style="background:' + sc(sid) + ';width:14px;height:14px"></span>' + h(s.short) + '</h1><p>' + h(s.name) + ' · ' + s.credits + ' credit' + (s.credits > 1 ? 's' : '') + ' · ' + h(teachers || 'Teacher') + '</p></div><span class="sp"></span>' + (ME.role === 'student' ? '<button class="btn pri" data-act="doubt-new" data-subj="' + sid + '">' + ic('pen') + 'Ask a doubt</button>' : '') + '</div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Modules</h2><span class="sp"></span><span class="small muted">Notes &amp; question banks</span></div>' + mods + '</section>' +
    '<div class="stack"><section class="card"><div class="card-h"><h2>Assignments</h2></div>' + (asg.length ? asg.map(function (f) { return fileRow(f, user, st); }).join('') : '<p class="small faint">None yet.</p>') + '<p class="small faint" style="margin-top:8px">View only for now; hand in as your teacher says.</p></section>' +
    '<section class="card"><div class="card-h"><h2>Projects</h2></div>' + (prj.length ? prj.map(function (f) { return fileRow(f, user, st); }).join('') : '<p class="small faint">None yet.</p>') + '</section></div></div>';
}
/* files: teacher uploads live in the browser's Cache Storage; sample files are generated */
const FILE_CACHE = 'present-files';
function fileBlob(f) {
  if (f.gen) return Promise.resolve(DB.sampleFile(f));
  if (!window.caches) return Promise.resolve(DB.sampleFile(f));
  return caches.open(FILE_CACHE).then(function (c) { return c.match('files/' + f.id + '/' + (f.version || 1)); }).then(function (r) { return r ? r.blob() : DB.sampleFile(f); }).catch(function () { return DB.sampleFile(f); });
}
function openFile(id) {
  const f = DB.file(id); if (!f) return;
  fileBlob(f).then(function (b) {
    const url = URL.createObjectURL(b);
    const isPdf = /pdf/.test(b.type) || /\.pdf$/i.test(f.fileName || '.pdf');
    const isImg = /^image\//.test(b.type);
    openSheet(sheetHead(h(SUBJ[f.subj].short + ' · ' + f.title), h(KIND[f.kind][0]) + (f.module ? ', Module ' + f.module : '') + ' · ' + h(DB.staff(f.by) ? DB.staff(f.by).name : '') + ' · ' + stWhen(f.updated || f.created)) +
      (isPdf ? '<iframe class="pdf" src="' + url + '" title="' + h(f.title) + '"></iframe>' : isImg ? '<img class="pdf" src="' + url + '" alt="' + h(f.title) + '">' : '<div class="empty"><b>' + h(f.fileName || f.title) + '</b>Preview isn\'t available for this file type.</div>') +
      '<div class="row" style="margin-top:12px"><a class="btn pri" href="' + url + '" download="' + h(f.fileName || (SUBJ[f.subj].short + '-' + f.title + '.pdf').replace(/\s+/g, '-')) + '">' + ic('down') + 'Download</a><span class="sp"></span><button class="btn" data-act="file-offline" data-id="' + h(f.id) + '">' + ic('cloud') + (DB.isOffline(userKey(), f.id) ? 'Saved offline' : 'Save offline') + '</button></div>');
    if (ME.role === 'student' || ME.role === 'parent') DB.markSubjectSeen(userKey(), f.subj);
  });
}
function toggleOffline(id) {
  const f = DB.file(id), user = userKey(), on = !DB.isOffline(user, id);
  const key = 'offline/' + id + '.pdf';
  const done = function () { DB.setOffline(user, id, on); toast(on ? 'Saved for offline reading' : 'Removed from this phone'); rerenderBehind(); };
  if (!window.caches) { done(); return; }
  caches.open('present-offline').then(function (c) { return on ? fileBlob(f).then(function (b) { return c.put(key, new Response(b, { headers: { 'Content-Type': b.type || 'application/pdf' } })); }) : c.delete(key); }).then(done, done);
}

/* ---------- Attendance ---------- */
function sAttendance(R) {
  const st = viewer(), t = DB.tallyStudent(st), rows = studentRows(st);
  const tbl = '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Subject</th><th class="r">Attended</th><th class="r">%</th><th class="r">Can miss now</th><th class="r">Left to test</th></tr></thead><tbody>' +
    rows.map(function (r) { const ex = DB.tallyStudent(st).per[r.s.id].excused; return '<tr><td data-label="Subject"><span class="row"><span class="dot" style="background:' + sc(r.s.id) + '"></span><b>' + h(r.s.short) + '</b></span><div class="small faint">' + h(r.s.name) + (ex ? ' · ' + ex + ' excused' : '') + '</div></td><td class="r num" data-label="Attended">' + r.att + '/' + r.held + '</td><td class="r" data-label="%"><span class="pill ' + r.st + ' num">' + pctTxt(r.pct) + '</span></td><td class="r num" data-label="Can miss now">' + (r.st === 'below' ? '<span class="bad-t small">attend ' + r.need + '</span>' : r.skip) + '</td><td class="r num" data-label="Left to test">' + r.rem + '</td></tr>'; }).join('') +
    '<tr class="tot"><td data-label=""><b>Overall</b></td><td class="r num" data-label="Attended"><b>' + t.att + '/' + t.held + '</b></td><td class="r" data-label="%"><b>' + pctTxt(t.pct) + '</b></td><td class="hide-s"></td><td class="r num" data-label="Left to test">' + t.rem + '</td></tr></tbody></table></div>';
  const days = Object.keys(t.days).sort().reverse();
  const hist = days.map(function (d) {
    const cls = DB.classesOn(st.section, d).filter(function (c) { return c.subj; });
    const chips = cls.map(function (c) { const p = DB.presentAt(st, d, c), ex = p === false && DB.isExcused(st.usn, d, c.pid); return '<span class="ach ' + (ex ? 'x' : p === true ? 'p' : p === false ? 'a' : 'u') + '" title="' + (ex ? 'Excused · ' : '') + ' title="' + h(SUBJ[c.subj].name + ', ' + hm(c.period.start)) + '">' + h(SUBJ[c.subj].short) + '<small>' + hm(c.period.start).replace(/ (AM|PM)/, '') + '</small></span>'; }).join('');
    const x = t.days[d];
    return '<div class="day-row" id="day-' + d + '"><div class="day-d"><b>' + DB.fmtShort(d) + '</b><span class="small ' + (x.att === x.held ? 'faint' : 'bad-t') + '">' + x.att + '/' + x.held + '</span></div><div class="day-c">' + chips + '</div></div>';
  }).join('');
  const nt = DB.nextTest();
  return parentBar() + '<div class="page-h"><div><h1>Attendance</h1><p>Minimum ' + MINP + '% in every subject, checked up to each internal test (next: ' + h(nt.label) + ', ' + DB.fmtShort(nt.date) + '). Updated the moment a teacher publishes; teachers can correct past classes, and every change is recorded.</p></div></div>' +
    '<section class="card" style="padding:0">' + tbl.replace('class="tbl-wrap"', 'class="tbl-wrap" style="border:0"') + '</section>' +
    '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Day by day</h2><span class="sp"></span><div class="legend"><span><i class="dot" style="background:var(--good)"></i>present</span><span><i class="dot" style="background:var(--bad)"></i>absent</span><span><i class="dot" style="background:var(--line-2)"></i>not taken yet</span><span><i class="dot" style="background:var(--sc6)"></i>excused</span></div></div>' + (hist || '<div class="empty"><b>No classes yet</b></div>') + '</section>';
}

/* ---------- Marks ---------- */
function sMarks() {
  const st = viewer();
  const rows = DB.sectionSubjects(st.section).map(function (s) {
    const m = DB.marksOf(st, s.id), c = cieEstimate(m, 'same');
    const L = ['IA 1', 'IA 2', 'IA 3', 'Assignment', 'Project'], k = { n: 0 };
    const cell = function (v, max) { const lb = L[k.n++]; return v === undefined || v === null || v === '' ? '<td class="r faint" data-label="' + lb + '">pending</td>' : '<td class="r num" data-label="' + lb + '">' + v + '<span class="faint small">/' + max + '</span></td>'; };
    return '<tr><td data-label="Subject"><span class="row"><span class="dot" style="background:' + sc(s.id) + '"></span><b>' + h(s.short) + '</b></span><div class="small faint" style="max-width:260px;white-space:normal">' + h(s.name) + ' · ' + s.credits + ' cr</div></td>' +
      cell(m.ia1, 25) + cell(m.ia2, 25) + cell(m.ia3, 25) + cell(m.asg, 10) + cell(m.prj, 15) +
      '<td class="r" data-label="CIE so far"><b class="num">' + (c.cie === null ? '–' : c.cie.toFixed(1)) + '</b><span class="faint small">/50</span></td></tr>';
  }).join('');
  const prev = DB.prevSems(st);
  return parentBar() + '<div class="page-h"><div><h1>Marks</h1><p>Published by the teachers. Internal (CIE) is out of 50: average of the IA tests (25) + assignment (10) + project or lab (15).</p></div></div>' +
    '<section class="card" style="padding:0"><div class="tbl-wrap" style="border:0"><table class="tbl stack"><thead><tr><th>Subject</th><th class="r">IA 1</th><th class="r">IA 2</th><th class="r">IA 3</th><th class="r">Assignment</th><th class="r">Project</th><th class="r">CIE so far*</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
    '<p class="small faint" style="margin-top:10px">* Pending parts are assumed at the same rate as the parts already published.</p>' +
    (prev.length ? '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Results so far</h2><span class="sp"></span><span class="small muted">CGPA ' + cgpaPrev(prev).toFixed(2) + '</span></div><div class="sem-row">' + prev.map(function (p) { return '<div class="sem-chip"><span class="small faint">Sem ' + p.sem + '</span><b>' + p.sgpa.toFixed(2) + '</b><span class="small faint">SGPA</span></div>'; }).join('') + '</div></section>' : '');
}
function cgpaPrev(prev) { let c = 0, s = 0; prev.forEach(function (p) { c += p.credits; s += p.credits * p.sgpa; }); return c ? s / c : 0; }

/* ---------- Targets (placeholder credits and grade table) ---------- */
function planFor(st, target) {
  // start every subject at a pass, then upgrade the cheapest subject until the SGPA target is met
  const subs = DB.sectionSubjects(st.section).map(function (s) {
    const c = cieEstimate(DB.marksOf(st, s.id), 'same');
    return { s: s, cie: c.cie === null ? 30 : c.cie };
  });
  const G = DB.GRADES.slice(0, -1); // passing grades, best first
  subs.forEach(function (x) {
    const passTotal = x.cie + DB.SEE_PASS / 2;
    x.gi = G.findIndex(function (g) { return passTotal >= g[0]; });
    if (x.gi < 0) x.gi = G.length - 1;
    x.need = function (gi) { return Math.max(DB.SEE_PASS, Math.ceil(2 * (G[gi][0] - x.cie))); };
  });
  const cr = subs.reduce(function (a, x) { return a + x.s.credits; }, 0);
  const sg = function () { return subs.reduce(function (a, x) { return a + x.s.credits * G[x.gi][1]; }, 0) / cr; };
  let guard = 0;
  while (sg() < target - 1e-9 && guard++ < 200) {
    let best = null;
    subs.forEach(function (x) { if (x.gi === 0) return; const n = x.need(x.gi - 1); if (n > 100) return; const cost = (n - x.need(x.gi)) / x.s.credits; if (!best || cost < best.cost) best = { x: x, cost: cost }; });
    if (!best) break;
    best.x.gi--;
  }
  return { subs: subs.map(function (x) { return { s: x.s, cie: x.cie, grade: G[x.gi], see: x.need(x.gi) }; }), sgpa: sg(), reached: sg() >= target - 1e-9, credits: cr };
}
function sTargets() {
  const st = viewer(), prev = DB.prevSems(st);
  const prevC = prev.reduce(function (a, p) { return a + p.credits; }, 0), prevCG = cgpaPrev(prev);
  const curCr = DB.sectionSubjects(st.section).reduce(function (a, s) { return a + s.credits; }, 0);
  const mode = UI.tgtMode, T = UI.tgt;
  let need = T, note = '';
  if (mode === 'cgpa') {
    need = prevC ? (T * (prevC + curCr) - prevC * prevCG) / curCr : T;
    note = 'To finish semester ' + st.sem + ' with a CGPA of ' + T.toFixed(1) + ' (now ' + prevCG.toFixed(2) + '), this semester\'s SGPA needs to be <b>' + (need > 10 ? 'above 10, not possible' : Math.max(0, need).toFixed(2)) + '</b>.';
  }
  const plan = planFor(st, Math.min(10, need));
  const rows = plan.subs.map(function (x) {
    const cls = x.see > 85 ? 'hard' : '';
    return '<div class="need"><span class="row" style="gap:6px;font-weight:700;font-size:13px"><span class="dot" style="background:' + sc(x.s.id) + '"></span>' + h(x.s.short) + '</span>' +
      '<div class="bar" title="Pass mark ' + DB.SEE_PASS + '"><i class="' + cls + '" style="width:' + Math.min(100, x.see) + '%"></i><span class="pass" style="left:' + DB.SEE_PASS + '%"></span></div><span class="v">' + x.see + '<small class="faint"> → ' + x.grade[2] + '</small></span></div>';
  }).join('');
  // what-if
  const X = UI.ext;
  let sum = 0;
  DB.sectionSubjects(st.section).forEach(function (s) { const c = cieEstimate(DB.marksOf(st, s.id), 'same'); const tot = (c.cie === null ? 30 : c.cie) + X / 2; sum += DB.gradeOf(tot, X)[1] * s.credits; });
  const proj = sum / curCr;
  const projCG = prevC ? (prevC * prevCG + curCr * proj) / (prevC + curCr) : proj;
  return parentBar() + '<div class="page-h"><div><h1>Targets</h1><p>Drag the sliders. Numbers update as you go.</p></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Aim for</h2><span class="sp"></span><div class="seg"><button class="' + (mode === 'sgpa' ? 'on' : '') + '" data-act="tgt-mode" data-v="sgpa">SGPA</button><button class="' + (mode === 'cgpa' ? 'on' : '') + '" data-act="tgt-mode" data-v="cgpa" ' + (prev.length ? '' : 'disabled') + '>CGPA</button></div></div>' +
    '<div class="row" style="align-items:flex-end"><span class="bigval">' + T.toFixed(1) + '</span><span class="muted" style="padding-bottom:6px">target ' + mode.toUpperCase() + '</span></div>' +
    '<input class="slider" type="range" min="5" max="10" step="0.1" value="' + T + '" data-act="tgt" aria-label="Target ' + mode.toUpperCase() + '">' +
    (note ? '<p class="small" style="margin:6px 0 4px">' + note + '</p>' : '') +
    '<p class="small muted" style="margin:6px 0 12px">' + (plan.reached ? 'The easiest way there: exam marks (out of 100) needed in each subject, and the grade it gives.' : '<b class="bad-t">Not reachable</b> even with 100 in every exam. The best possible SGPA is shown below.') + '</p>' + rows +
    '<div class="row" style="margin-top:10px"><span class="small muted">This plan gives SGPA</span><b class="num">' + plan.sgpa.toFixed(2) + '</b></div>' +
    '<div class="legend" style="margin-top:8px"><span><i class="dot" style="background:var(--accent)"></i>within reach</span><span><i class="dot" style="background:var(--warn)"></i>above 85, tough</span><span>| pass line ' + DB.SEE_PASS + '</span></div></section>' +
    '<section class="card"><div class="card-h"><h2>What if ' + (ME.role === 'parent' ? 'they score' : 'I score') + '…</h2></div>' +
    '<div class="row" style="align-items:flex-end"><span class="bigval">' + X + '</span><span class="muted" style="padding-bottom:6px">in every exam</span></div>' +
    '<input class="slider" type="range" min="35" max="100" step="1" value="' + X + '" data-act="ext" aria-label="Expected exam marks">' +
    '<div class="proj"><div><div class="small muted">Projected SGPA</div><div class="bigval" style="font-size:52px">' + proj.toFixed(2) + '</div></div>' + (prev.length ? '<div><div class="small muted">Projected CGPA</div><div class="bigval" style="font-size:52px">' + projCG.toFixed(2) + '</div></div>' : '') + '</div>' +
    '<details class="scheme"><summary>Grading scheme used (placeholder)</summary><p class="small muted">Credits per subject are placeholders until the college sends its scheme. Total = internal (50) + exam ÷ 2. Exam pass mark ' + DB.SEE_PASS + '.</p><div class="sem-row">' + DB.GRADES.map(function (g) { return '<div class="sem-chip"><b>' + g[2] + '</b><span class="small faint">' + (g[0] ? g[0] + '+' : '<40') + ' → ' + g[1] + '</span></div>'; }).join('') + '</div></details></section></div>';
}

/* ---------- Announcements ---------- */
function annCard(a, opts) {
  opts = opts || {};
  const sf = DB.staff(a.from);
  const aud = a.aud.scope === 'college' ? 'Whole college' : a.aud.sections.map(secLabel).join(', ');
  return '<article class="ann ' + (a.urgent ? 'urgent' : '') + (a.pinned && (!a.expires || a.expires >= DB.today()) ? ' pinned' : '') + '" id="a-' + h(a.id) + '">' +
    '<div class="ann-h"><span class="avatar" style="width:34px;height:34px">' + h(initials(sf.name)) + '</span><span><b>' + h(sf.name) + '</b><span class="small faint">' + ROLES[sf.role].name + (sf.dept ? ' · ' + sf.dept : '') + ' · ' + stWhen(a.scheduled || a.created) + (a.scheduled ? ' (scheduled)' : '') + '</span></span><span class="sp"></span>' +
    (a.urgent ? '<span class="pill below">' + ic('alert', 12) + 'Urgent</span>' : '') + (a.pinned && (!a.expires || a.expires >= DB.today()) ? '<span class="pill info">' + ic('pin', 12) + 'Pinned' + (a.expires ? ' to ' + DB.fmtShort(a.expires) : '') + '</span>' : '') + '</div>' +
    '<h3>' + h(a.title) + '</h3><p>' + h(a.body).replace(/\n/g, '<br>') + '</p>' +
    ((a.attach || []).length ? '<div class="attach">' + a.attach.map(function (n, i) { return '<button class="chip-btn" data-act="ann-file" data-id="' + h(a.id) + '" data-i="' + i + '">' + ic('clip', 13) + h(typeof n === 'string' ? n : n.name) + '</button>'; }).join('') + '</div>' : '') +
    (opts.staff ? '<div class="ann-f small faint">To ' + h(aud) + ' · <b>Seen by ' + DB.seenCount(a) + ' of ' + DB.audienceSize(a) + '</b>' + (a.expires ? ' · expires ' + DB.fmtShort(a.expires) : '') + '</div>' : '<div class="ann-f small faint">To ' + h(aud) + '</div>') + '</article>';
}
function sNews() {
  const st = viewer();
  const list = DB.annFor(st);
  const pinned = list.filter(function (a) { return a.pinned; }), rest = list.filter(function (a) { return !a.pinned; });
  if (ME.role === 'student') setTimeout(function () { list.forEach(function (a) { DB.markSeen(a.id, st.usn); }); }, 800);
  return parentBar() + '<div class="page-h"><div><h1>Announcements</h1><p>From the Principal, the ' + st.dept + ' HOD and your teachers.</p></div></div>' +
    (list.length ? pinned.concat(rest).map(function (a) { return annCard(a); }).join('') : '<section class="card"><div class="empty"><b>No announcements</b></div></section>');
}

/* ---------- Calendar + timetable ---------- */
function sCalendar() {
  const st = viewer(), t = DB.tallyStudent(st);
  return parentBar() + '<div class="page-h"><div><h1>Calendar &amp; timetable</h1><p>College days, tests and events, with attendance on each day.</p></div></div>' +
    calendarCard(function (k) { return t.days[k]; }) +
    '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Weekly timetable · ' + secLabel(st.section) + '</h2></div>' + ttGrid(DB.ttFor(st.section, DB.today()), st.section) + '</section>';
}
function calendarCard(dayData) {
  const months = [];
  for (let d = RANGE_START.slice(0, 7); d <= RANGE_END.slice(0, 7);) { months.push(d); const dt = dateOf(d + '-01'); dt.setMonth(dt.getMonth() + 1); d = keyOf(dt).slice(0, 7); }
  if (!UI.month) UI.month = DB.today().slice(0, 7);
  const mi = Math.max(0, months.indexOf(UI.month));
  const m = months[mi], first = dateOf(m + '-01'), lead = (first.getDay() + 6) % 7;
  let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (x) { return '<div class="h">' + x + '</div>'; }).join('');
  for (let i = 0; i < lead; i++) cells += '<div class="d x"></div>';
  const dt = new Date(first);
  while (keyOf(dt).slice(0, 7) === m) {
    const k = keyOf(dt), info = DB.dayInfo(k), day = dayData ? dayData(k) : null;
    let cls = '', lb = '';
    if (k < RANGE_START || k > RANGE_END) cls = 'wk';
    else if (info.kind === 'off') { cls = info.type === 'test' || info.type === 'labtest' ? 'test' : (info.type === 'noclass' ? 'wk' : 'off'); lb = info.type === 'noclass' ? '' : info.label; }
    else if (info.kind === 'event') { cls = 'event'; lb = info.label; }
    else if (info.type !== 'regular') lb = info.label;
    if (k === DB.today()) cls += ' today';
    const bar = day ? '<div class="bar"><b style="width:' + (day.att / day.held * 100) + '%"></b><s style="width:' + ((day.held - day.att) / day.held * 100) + '%"></s></div>' : '';
    const tip = fmtDate(k, true) + (lb ? ' · ' + lb : '') + (day ? ' · ' + day.att + '/' + day.held + ' attended' : '') + (DB.isClassDay(k) ? ' · batches ' + DB.batchesFor(k).map(hm).join(', ') : '');
    cells += '<div class="d ' + cls + '" data-tip="' + h(tip) + '"><span>' + dt.getDate() + '</span><span class="lb">' + h(lb) + '</span>' + bar + '</div>';
    dt.setDate(dt.getDate() + 1);
  }
  return '<section class="card"><div class="card-h"><button class="btn icon sm" data-act="month" data-d="-1" ' + (mi === 0 ? 'disabled' : '') + ' aria-label="Previous month">' + ic('left') + '</button>' +
    '<h2 style="min-width:120px;text-align:center">' + MON[first.getMonth()] + ' ' + first.getFullYear() + '</h2><button class="btn icon sm" data-act="month" data-d="1" ' + (mi === months.length - 1 ? 'disabled' : '') + ' aria-label="Next month">' + ic('right') + '</button><span class="sp"></span>' +
    '<div class="legend"><span><i class="dot" style="background:var(--warn-soft);outline:1px solid var(--warn)"></i>Holiday</span><span><i class="dot" style="background:color-mix(in srgb,var(--accent-2) 30%,var(--surface))"></i>Test</span><span><i class="dot" style="background:var(--good-soft);outline:1px solid var(--good)"></i>Event</span>' + (dayData ? '<span><i class="dot" style="background:var(--good)"></i>Attended</span><span><i class="dot" style="background:var(--bad)"></i>Missed</span>' : '') + '</div></div>' +
    '<div class="cal">' + cells + '</div></section>';
}
function ttGrid(tt, sec, opts) {
  opts = opts || {};
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const subs = DB.sectionSubjects(sec);
  let g = '<div class="c hd"></div>' + DB.PERIODS.map(function (p) { return '<div class="c hd">P' + p.label + '<br>' + hm(p.start).replace(/ (AM|PM)/, '') + '</div>'; }).join('');
  days.forEach(function (dn, d) {
    g += '<div class="c hd" style="display:grid;place-items:center">' + dn + '</div>';
    DB.PERIODS.forEach(function (p) {
      const v = (tt[d] || {})[p.id];
      if (opts.edit) {
        g += '<select class="in sm" style="width:100%;padding:0 4px;font-size:12px" data-act="tt-cell" data-d="' + d + '" data-p="' + p.id + '" aria-label="' + dn + ' period ' + p.label + '"><option value="">—</option>' + subs.map(function (s) { return '<option value="' + s.id + '"' + (v === s.id ? ' selected' : '') + '>' + s.short + '</option>'; }).join('') + '<option value="LIB"' + (v === 'LIB' ? ' selected' : '') + '>Library</option></select>';
      } else {
        const prev = opts.compare ? (opts.compare[d] || {})[p.id] : undefined;
        const chg = opts.compare && (prev || '') !== (v || '');
        g += '<div class="c ' + (chg ? 'chg' : '') + (!v || v === 'LIB' ? ' free' : '') + '" style="' + (SUBJ[v] ? 'border-left:4px solid ' + sc(v) : '') + '">' + (SUBJ[v] ? h(SUBJ[v].short) : v === 'LIB' ? 'Library' : '') + '</div>';
      }
    });
  });
  return '<div style="overflow-x:auto"><div class="ttg" style="grid-template-columns:46px repeat(' + DB.PERIODS.length + ',minmax(70px,1fr));min-width:600px">' + g + '</div></div>' +
    '<p class="small faint" style="margin-top:8px">Break 10:10–10:25 · Lunch 12:15–1:15 · Friday ends at 3:00.</p>';
}


