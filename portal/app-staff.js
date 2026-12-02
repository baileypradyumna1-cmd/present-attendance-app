/* =====================================================================
   Present demo, part 3: teacher, HOD, Principal and college admin.
   ===================================================================== */

/* ---------- Teacher: first-time subject setup (also "My subjects") ---------- */
function tSetup() {
  const me = meObj(), first = !DB.teachingConfirmed(me.id);
  const list = UI.setupDraft || DB.teaching(me.id).map(function (x) { return x.subj + '|' + x.section; });
  UI.setupDraft = list;
  const subs = DB.SUBJECTS.filter(function (s) { return s.dept === me.dept; });
  const sems = {};
  subs.forEach(function (s) { (sems[s.sem] = sems[s.sem] || []).push(s); });
  const body = Object.keys(sems).map(function (sem) {
    const secs = DB.SECTIONS.filter(function (x) { return x.dept === me.dept && x.sem === +sem; });
    return '<div class="setup-sem"><h3>Semester ' + sem + '</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th>' + secs.map(function (x) { return '<th class="r">' + x.label + '</th>'; }).join('') + '</tr></thead><tbody>' +
      sems[sem].map(function (s) { return '<tr><td><span class="row"><span class="dot" style="background:' + sc(s.id) + '"></span><b>' + h(s.short) + '</b></span><div class="small faint">' + h(s.name) + '</div></td>' + secs.map(function (x) { const k = s.id + '|' + x.id; return '<td class="r"><input type="checkbox" class="chk" data-act="setup-tick" data-k="' + k + '" ' + (list.indexOf(k) >= 0 ? 'checked' : '') + ' aria-label="' + h(s.short + ' ' + x.label) + '"></td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div></div>';
  }).join('');
  return '<div class="page-h"><div><h1>' + (first ? 'Welcome, ' + h(firstName(me.name)) + '. Which classes do you take?' : 'My subjects') + '</h1><p>' + (first ? 'Tick the subjects and sections you teach. We pre-ticked them from the timetable. You can change this later, or leave it as it is.' : 'Uploads, attendance and announcements use this list. Your HOD can see and correct it.') + '</p></div></div>' +
    '<section class="card">' + body + '<div class="row" style="margin-top:14px"><span class="small muted">' + list.length + ' class' + (list.length === 1 ? '' : 'es') + ' ticked</span><span class="sp"></span>' + (first ? '' : '<button class="btn ghost" data-act="setup-reset">Undo changes</button>') + '<button class="btn pri" data-act="setup-save">' + (first ? 'Looks right, continue' : 'Save') + ' ' + ic('right') + '</button></div></section>' +
    (me.classOf ? '<p class="small faint" style="margin-top:10px">You are the class teacher of ' + secLabel(me.classOf) + ', so you can also announce to that section.</p>' : '');
}

/* ---------- Classes + tap-the-seat ---------- */
function tClasses(R) {
  if (R.tab === 'classes' && R.arg) return tTake(R);
  const me = meObj(), d = DB.today(), now = DB.nowMin();
  const list = DB.sessionsFor(me.id, d);
  let prev = addDays(d, -1), n = 0; while (!DB.sessionsFor(me.id, prev).length && n++ < 20) prev = addDays(prev, -1);
  const other = UI.clsDate && UI.clsDate < d ? UI.clsDate : prev;
  const taken = list.filter(function (s) { return s.taken; }).length;
  const cur = list.filter(function (s) { return now >= s.period.start - 10 && now < s.period.end; })[0];
  const item = function (s) {
    const vs = DB.sessionVersions(s.section, s.date, s.c), last = vs[vs.length - 1];
    const isNow = s.date === d && now >= s.period.start && now < s.period.end;
    const right = last ? '<span class="pill ok">' + ic('check') + (vs.length > 1 ? 'Edited' : 'Taken') + ' · ' + last.absent.length + ' absent</span>' : (isNow ? '<span class="pill info">Now · take it</span>' : (now >= s.period.end || s.date < d) ? '<span class="pill edge">Not taken</span>' : '<span class="pill">Later</span>');
    return '<button class="sess ' + (isNow ? 'now' : '') + '" data-act="open-sess" data-key="' + h(s.key) + '"><span class="t">' + hm(s.period.start) + '<br>P' + s.period.label + '</span>' +
      '<span><b>' + h(SUBJ[s.subj].short) + ' · ' + secLabel(s.section) + '</b><div class="small faint">' + DB.sectionStudents(s.section).length + ' students' + (last ? ' · absences went out ' + stWhen(DB.deliveryFor(vs[0].at).at) : '') + '</div></span>' + right + '</button>';
  };
  const otherList = DB.sessionsFor(me.id, other);
  return '<div class="page-h"><div><h1>' + greeting() + ', ' + h(firstName(me.name)) + '</h1><p>' + h(DB.teaching(me.id).map(function (x) { return SUBJ[x.subj].short + ' ' + secLabel(x.section).split(' ')[1]; }).join(' · ')) + '</p></div></div>' +
    (cur ? '<button class="now-cta" data-act="open-sess" data-key="' + h(cur.key) + '"><span class="now-ic">' + ic('grid', 22) + '</span><span><b>' + (cur.taken ? 'Open ' : 'Take attendance: ') + h(SUBJ[cur.subj].short) + ' · ' + secLabel(cur.section) + '</b><span>Period ' + cur.period.label + ' · ' + hm(cur.period.start) + '–' + hm(cur.period.end) + '</span></span>' + ic('right', 20) + '</button>' : '') +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Classes today</div><div class="v">' + list.length + '</div><div class="s">' + fmtDate(d) + '</div></div>' +
    '<div class="card kpi"><div class="k">Taken</div><div class="v">' + taken + ' / ' + list.length + '</div><div class="s">visible to students at once</div></div>' +
    '<div class="card kpi span2"><div class="k">Absence batches today</div><div class="v" style="font-size:22px">' + (DB.batchesFor(d).map(hm).join(' · ') || 'None') + '</div><div class="s">You can correct any class later; each change asks for a reason and is recorded. A change after the last batch goes out at 10:25 the next morning.</div></div></div>' +
    '<section class="card"><div class="card-h"><h2>Today</h2></div><div class="sess-list">' + (list.length ? list.map(item).join('') : '<div class="empty"><b>No classes today</b>' + h(DB.dayInfo(d).label || '') + '</div>') + '</div></section>' +
    '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Edit an earlier class</h2><span class="sp"></span><input class="in sm" type="date" data-act="cls-date" min="' + DB.HIST_START + '" max="' + addDays(d, -1) + '" value="' + other + '" aria-label="Pick a date"></div><div class="sess-list">' + (otherList.length ? otherList.map(item).join('') : '<div class="empty"><b>No classes on ' + DB.fmtShort(other) + '</b>' + h(DB.dayInfo(other).label || '') + '</div>') + '</div></section>';
}
function tTake(R) {
  const s = DB.findSession(R.arg);
  if (!s) return '<div class="empty"><b>Class not found</b><a href="#/' + ME.role + '/classes">Back to classes</a></div>';
  const roster = DB.sectionStudents(s.section);
  const vs = DB.sessionVersions(s.section, s.date, s.c);
  const editable = DB.canCorrect(s);
  if (!UI.take || UI.take.key !== s.key) {
    const marks = {};
    if (vs.length) roster.forEach(function (st) { marks[st.usn] = vs[vs.length - 1].absent.indexOf(st.usn) >= 0 ? 'a' : 'p'; });
    UI.take = { key: s.key, marks: marks, orig: JSON.stringify(marks), editing: vs.length > 0 };
  }
  let seats = '';
  roster.forEach(function (st, i) {
    if (i % 6 === 3) seats += '<span class="aisle"></span>';
    const m = UI.take.marks[st.usn] || '';
    seats += '<button class="seat ' + m + '" data-usn="' + st.usn + '" ' + (editable ? '' : 'disabled') + ' aria-pressed="' + (m === 'a') + '" aria-label="Roll ' + st.roll + ', ' + h(st.name) + ', ' + (m === 'a' ? 'absent' : m === 'p' ? 'present' : 'not marked') + '" style="transition-delay:' + ((i % 6) * 25 + Math.floor(i / 6) * 40) + 'ms">' + st.roll + '<small>' + h(st.name.split(' ')[0]) + '</small></button>';
  });
  const first = vs[0];
  const history = DB.editRecords(function (e) { return e.key === s.key; });
  const name = function (u) { const x = DB.student(u); return x ? x.name : u; };
  return '<div class="page-h"><div><a href="#/' + ME.role + '/classes" class="small">' + ic('left', 13) + ' All classes</a><h1>' + h(SUBJ[s.subj].short) + ' · ' + secLabel(s.section) + '</h1>' +
    '<p>' + fmtDate(s.date, true) + ' · Period ' + s.period.label + ' · ' + hm(s.period.start) + '–' + hm(s.period.end) + '</p></div></div>' +
    (editable ? '' : '<div class="note-card" style="margin-bottom:12px">' + ic('lock', 15) + '<span>This class hasn\'t started yet. Use the demo clock to move to ' + hm(s.period.start) + '.</span></div>') +
    (vs.length ? '<div class="note-card" style="margin-bottom:12px">' + ic('clock', 15) + '<span>First published ' + stWhen(first.at) + '; absences ' + (DB.deliveryFor(first.at).at <= DB.now() ? 'went out' : 'go out') + ' in the <b>' + stTime(DB.deliveryFor(first.at).at) + '</b> batch. Changes now are recorded with your name and reason, and students see the corrected value.</span></div>' : '') +
    '<section class="card"><div class="row wrapr" style="margin-bottom:14px"><button class="btn good" data-act="all-present" ' + (editable ? '' : 'disabled') + '>' + ic('check') + 'Mark all present</button><button class="btn ghost" data-act="clear-marks" ' + (editable ? '' : 'disabled') + '>Clear</button><span class="sp"></span><span class="small muted">Tap a seat: present → absent → present</span></div>' +
    '<div class="board">FRONT · BOARD</div><div class="seats six" id="seats">' + seats + '</div>' +
    '<div id="absent-list" class="small muted" style="margin-top:14px"></div>' +
    (UI.take.editing ? '<label class="fld" style="margin-top:14px"><span>Reason for the change (required, goes in the edit record)</span><input class="in" id="edit-reason" placeholder="e.g. Student was at the sports meet with permission" value="' + h(UI.take.reason || '') + '"></label>' : '') + '</section>' +
    (history.length ? '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Edit record</h2><span class="sp"></span><span class="small muted">seen by you, the HOD, Principal and admin</span></div>' + history.map(function (e) { return '<div class="note-item">' + e.changes.map(function (c) { return h(name(c.usn)) + ': <s class="faint">' + c.from + '</s> → <b>' + c.to + '</b>'; }).join('<br>') + '<div class="small">Reason: ' + (e.reason ? '“' + h(e.reason) + '”' : '<i class="faint">none</i>') + '</div><div class="small faint">' + h(e.by) + ' · ' + stWhen(e.at) + '</div></div>'; }).join('') + '</section>' : '') +
    '<div class="take-bar"><div class="count" id="counts"></div><span class="sp"></span><button class="btn pri" data-act="publish" data-key="' + h(s.key) + '" id="pub" ' + (editable ? '' : 'disabled') + '>Publish</button></div>';
}
function updateCounts() {
  if (!UI.take) return;
  const s = DB.findSession(UI.take.key); if (!s) return;
  const roster = DB.sectionStudents(s.section);
  let p = 0, a = 0; const absentees = [];
  roster.forEach(function (st) { const m = UI.take.marks[st.usn]; if (m === 'p') p++; else if (m === 'a') { a++; absentees.push(st); } });
  const u = roster.length - p - a;
  const c = $('#counts'); if (!c) return;
  c.innerHTML = '<span style="color:var(--good-text)"><b>' + p + '</b> present</span><span style="color:var(--bad-text)"><b>' + a + '</b> absent</span>' + (u ? '<span class="faint"><b>' + u + '</b> unmarked</span>' : '');
  const pub = $('#pub');
  const changed = JSON.stringify(UI.take.marks) !== UI.take.orig;
  pub.disabled = !DB.canCorrect(s) || u > 0 || !changed;
  pub.textContent = u > 0 ? 'Mark everyone to publish' : !changed && UI.take.editing ? 'No changes' : UI.take.editing ? 'Save change' : 'Publish attendance';
  $('#absent-list').innerHTML = absentees.length ? '<b>Absent:</b> ' + absentees.map(function (st) { return st.roll + ' ' + h(st.name); }).join(' · ') : '';
}
function setSeat(el, m) { UI.take.marks[el.dataset.usn] = m; el.className = 'seat ' + m; el.setAttribute('aria-pressed', String(m === 'a')); }

/* ---------- Uploads (library) ---------- */
function tLibrary() {
  const me = meObj(), list = DB.teaching(me.id);
  const subs = {}; list.forEach(function (x) { (subs[x.subj] = subs[x.subj] || []).push(x.section); });
  const sids = Object.keys(subs);
  if (!sids.length) return '<div class="empty"><b>No classes in your list</b><a href="#/' + ME.role + '/setup">Pick your subjects</a></div>';
  if (!UI.up || sids.indexOf(UI.up.subj) < 0) UI.up = { subj: sids[0], kind: 'notes', module: 1, title: '', due: addDays(DB.today(), 7), sections: subs[sids[0]].slice(), replace: null, note: '' };
  const U = UI.up;
  const mine = DB.allFiles().filter(function (f) { return f.by === me.id; }).sort(function (a, b) { return (a.updated || a.created) < (b.updated || b.created) ? 1 : -1; });
  const kinds = [['notes', 'Module notes'], ['qb', 'Question bank'], ['assignment', 'Assignment'], ['project', 'Project']];
  const form = '<section class="card"><div class="card-h"><h2>' + (U.replace ? 'Replace a file' : 'Upload') + '</h2>' + (U.replace ? '<span class="sp"></span><button class="btn sm ghost" data-act="up-cancel">Cancel</button>' : '') + '</div>' +
    '<div class="steps-form"><div class="sf"><span class="sf-n">1</span><label class="fld"><span>Subject</span><select class="in" data-act="up-subj" ' + (U.replace ? 'disabled' : '') + '>' + sids.map(function (s) { return '<option value="' + s + '"' + (s === U.subj ? ' selected' : '') + '>' + SUBJ[s].short + ' · ' + h(SUBJ[s].name) + '</option>'; }).join('') + '</select></label></div>' +
    '<div class="sf"><span class="sf-n">2</span><div class="fld"><span>What is it?</span><div class="seg wrap">' + kinds.map(function (k) { return '<button type="button" class="' + (U.kind === k[0] ? 'on' : '') + '" data-act="up-kind" data-v="' + k[0] + '" ' + (U.replace ? 'disabled' : '') + '>' + k[1] + '</button>'; }).join('') + '</div>' +
    (U.kind === 'notes' || U.kind === 'qb' ? '<div class="seg" style="margin-top:8px">' + [1, 2, 3, 4, 5].map(function (m) { return '<button type="button" class="' + (U.module === m ? 'on' : '') + '" data-act="up-mod" data-v="' + m + '" ' + (U.replace ? 'disabled' : '') + '>Module ' + m + '</button>'; }).join('') + '</div>' : '<div class="row wrapr" style="margin-top:8px"><input class="in" style="flex:1;min-width:180px" id="up-title" placeholder="Title, e.g. Assignment 3" value="' + h(U.title) + '"><label class="small muted row">Due <input class="in sm" type="date" id="up-due" min="' + DB.today() + '" value="' + h(U.due) + '"></label></div>') + '</div></div>' +
    '<div class="sf"><span class="sf-n">3</span><div class="fld"><span>Sections</span><div class="row wrapr">' + subs[U.subj].map(function (sec) { return '<label class="tick"><input type="checkbox" data-act="up-sec" value="' + sec + '" ' + (U.sections.indexOf(sec) >= 0 ? 'checked' : '') + '>' + secLabel(sec) + '</label>'; }).join('') + (subs[U.subj].length > 1 ? '<button type="button" class="btn sm ghost" data-act="up-all">All my ' + h(SUBJ[U.subj].short) + ' sections</button>' : '') + '</div><span class="small faint">One stored file reaches every ticked section. Replacing it updates all of them.</span></div></div>' +
    '<div class="sf"><span class="sf-n">4</span><div class="fld"><span>File</span><label class="drop sm" id="up-drop"><input type="file" id="up-file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" hidden><span id="up-fname">' + ic('upload') + ' Choose a file (PDF, Word, PowerPoint or image, up to 25 MB)</span></label><span class="small faint">No file to hand? Leave it empty and the demo makes a sample PDF.</span>' +
    '<input class="in" id="up-note" placeholder="Note for students (optional)" value="' + h(U.note) + '" style="margin-top:8px"></div></div></div>' +
    '<div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn pri" data-act="up-go">' + ic('upload') + (U.replace ? 'Replace for all sections' : 'Publish to ' + U.sections.length + ' section' + (U.sections.length === 1 ? '' : 's')) + '</button></div></section>';
  const lib = '<section class="card" style="margin-top:16px"><div class="card-h"><h2>My files</h2><span class="sp"></span><span class="small muted">' + mine.length + ' files</span></div>' +
    mine.slice(0, 40).map(function (f) { return '<div class="file"><span class="file-ic k-' + f.kind + '">' + ic(KIND[f.kind][1], 18) + '</span><span class="file-main"><b>' + h(SUBJ[f.subj].short + ' · ' + f.title) + (f.version > 1 ? ' <span class="pill sm">v' + f.version + '</span>' : '') + '</b><span class="small faint">' + f.sections.map(secLabel).join(', ') + ' · ' + stWhen(f.updated || f.created) + (f.due ? ' · due ' + DB.fmtShort(f.due) : '') + '</span></span><span class="file-act"><button class="btn sm ghost" data-act="file-open" data-id="' + h(f.id) + '">Open</button><button class="btn sm" data-act="up-replace" data-id="' + h(f.id) + '">Replace</button></span></div>'; }).join('') + '</section>';
  return '<div class="page-h"><div><h1>Uploads</h1><p>Notes, question banks, assignments and projects, filed under the right subject for every section you tick.</p></div></div>' + form + lib;
}
function readUpForm() {
  const U = UI.up; if (!U) return;
  const t = $('#up-title'), d = $('#up-due'), n = $('#up-note');
  if (t) U.title = t.value; if (d) U.due = d.value; if (n) U.note = n.value;
}
function doUpload() {
  readUpForm();
  const me = meObj(), U = UI.up, inp = $('#up-file'), fileObj = inp && inp.files[0];
  if (!U.sections.length) { toast('Tick at least one section'); return; }
  if ((U.kind === 'assignment' || U.kind === 'project') && !U.title.trim()) { toast('Give it a title'); return; }
  if (fileObj && fileObj.size > 25 * 1024 * 1024) { toast('That file is over 25 MB'); return; }
  let rec;
  if (U.replace) {
    const old = DB.file(U.replace);
    rec = Object.assign({}, old, { version: (old.version || 1) + 1, updated: DB.now(), sections: U.sections.slice(), gen: !fileObj && old.gen, note: U.note || old.note });
  } else {
    const title = U.kind === 'notes' ? 'Module ' + U.module + ' notes' : U.kind === 'qb' ? 'Module ' + U.module + ' question bank' : U.title.trim();
    rec = { id: 'u' + Date.now(), subj: U.subj, sections: U.sections.slice(), kind: U.kind, module: U.kind === 'notes' || U.kind === 'qb' ? U.module : undefined, title: title, created: DB.now(), by: me.id, version: 1, gen: !fileObj, note: U.note };
    if (U.kind === 'assignment' || U.kind === 'project') rec.due = U.due;
  }
  if (fileObj) { rec.fileName = fileObj.name; rec.size = Math.max(1, Math.round(fileObj.size / 1024)); rec.gen = false; } else if (!rec.size) rec.size = 120;
  const finish = function () { DB.saveFile(rec, me.name); toast((U.replace ? 'Replaced for ' : 'Published to ') + rec.sections.map(secLabel).join(', ')); UI.up = null; render(); };
  if (fileObj && window.caches) caches.open(FILE_CACHE).then(function (c) { return c.put('files/' + rec.id + '/' + (rec.version || 1), new Response(fileObj, { headers: { 'Content-Type': fileObj.type || 'application/octet-stream' } })); }).then(finish, finish);
  else finish();
}

/* ---------- Announcements (composer limited by role) ---------- */
function tAnnounce() {
  const me = meObj(), allowed = DB.allowedSections(me);
  if (!UI.ann) UI.ann = { mode: me.role === 'principal' ? 'college' : me.role === 'hod' ? 'dept' : 'sections', depts: [], sems: [], sections: me.classOf ? [me.classOf] : allowed.slice(0, 1), title: '', body: '', urgent: false, pinned: false, expires: addDays(DB.today(), 7), schedule: false, at: DB.today() + 'T' + DB.hhmm(Math.min(1200, DB.nowMin() + 60)), files: [] };
  const A = UI.ann;
  const modes = me.role === 'principal' ? [['college', 'Whole college'], ['depts', 'Branches'], ['sems', 'Semester across branches'], ['sections', 'Sections']] : me.role === 'hod' ? [['dept', 'Whole department'], ['sems', 'A semester'], ['sections', 'Sections']] : [['sections', 'My sections']];
  let pickHtml = '';
  if (A.mode === 'depts') pickHtml = DB.DEPTS.map(function (d) { return '<label class="tick"><input type="checkbox" data-act="ann-pick" data-k="depts" value="' + d.id + '" ' + (A.depts.indexOf(d.id) >= 0 ? 'checked' : '') + '>' + d.short + '</label>'; }).join('');
  if (A.mode === 'sems') pickHtml = DB.SEMS.map(function (s) { return '<label class="tick"><input type="checkbox" data-act="ann-pick" data-k="sems" value="' + s + '" ' + (A.sems.indexOf(s) >= 0 ? 'checked' : '') + '>Semester ' + s + (me.role === 'hod' ? ' ' + me.dept : ' (all branches)') + '</label>'; }).join('');
  if (A.mode === 'sections') pickHtml = allowed.map(function (s) { return '<label class="tick"><input type="checkbox" data-act="ann-pick" data-k="sections" value="' + s + '" ' + (A.sections.indexOf(s) >= 0 ? 'checked' : '') + '>' + secLabel(s) + (me.classOf === s ? ' <span class="pill sm">class teacher</span>' : '') + '</label>'; }).join('');
  const target = annTargets();
  const n = target.reduce(function (a, s) { return a + DB.sectionStudents(s).length; }, 0);
  const sent = DB.allAnnsBy(me.id);
  return '<div class="page-h"><div><h1>Announce</h1><p>' + (me.role === 'principal' ? 'You can reach the whole college, any branches, a semester across branches, or any section.' : me.role === 'hod' ? 'You can reach anyone in ' + me.dept + ': the whole department, a semester, or chosen sections.' : 'You can reach the sections you teach' + (me.classOf ? ' and your own class, ' + secLabel(me.classOf) : '') + '.') + ' Announcements go out at once.</p></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>New announcement</h2></div>' +
    '<div class="fld"><span>Who should get it?</span><div class="seg wrap">' + modes.map(function (m) { return '<button type="button" class="' + (A.mode === m[0] ? 'on' : '') + '" data-act="ann-mode" data-v="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' + (pickHtml ? '<div class="row wrapr" style="margin-top:8px">' + pickHtml + '</div>' : '') + '<span class="small ' + (n ? 'muted' : 'bad-t') + '">' + (n ? 'Reaches ' + n + ' students in ' + target.length + ' section' + (target.length === 1 ? '' : 's') : 'Pick who should get it') + '</span></div>' +
    '<label class="fld" style="margin-top:12px"><span>Title</span><input class="in" id="ann-title" maxlength="90" value="' + h(A.title) + '" placeholder="e.g. Extra class on Saturday"></label>' +
    '<label class="fld" style="margin-top:10px"><span>Message</span><textarea class="in" id="ann-body" rows="4" placeholder="Write the details">' + h(A.body) + '</textarea></label>' +
    '<div class="fld" style="margin-top:10px"><span>Attachments</span><label class="drop sm"><input type="file" id="ann-files" multiple hidden accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"><span id="ann-fname">' + ic('clip') + ' Add a circular, poster or PDF</span></label></div>' +
    '<div class="opts"><label class="tick"><input type="checkbox" data-act="ann-opt" data-k="urgent" ' + (A.urgent ? 'checked' : '') + '><b>Urgent</b><span class="small faint">red, kept on top until opened</span></label>' +
    '<label class="tick"><input type="checkbox" data-act="ann-opt" data-k="pinned" ' + (A.pinned ? 'checked' : '') + '><b>Pin</b><span class="small faint">until</span><input class="in sm" type="date" id="ann-exp" min="' + DB.today() + '" value="' + h(A.expires) + '"></label>' +
    '<label class="tick"><input type="checkbox" data-act="ann-opt" data-k="schedule" ' + (A.schedule ? 'checked' : '') + '><b>Schedule</b><input class="in sm" type="datetime-local" id="ann-at" min="' + DB.now() + '" value="' + h(A.at) + '"></label></div>' +
    '<p class="lg-err" id="ann-err"></p><div class="row"><span class="sp"></span><button class="btn pri" data-act="ann-post">' + ic('megaphone') + (A.schedule ? 'Schedule' : 'Post now') + '</button></div></section>' +
    '<section class="card"><div class="card-h"><h2>Sent</h2><span class="sp"></span><span class="small muted">' + sent.length + '</span></div>' + (sent.length ? sent.map(function (a) { return annCard(a, { staff: true }); }).join('') : '<p class="small faint">Nothing sent yet.</p>') + '</section></div>';
}
function annTargets() {
  const me = meObj(), A = UI.ann, allowed = DB.allowedSections(me);
  let secs = [];
  if (A.mode === 'college') secs = DB.SECTIONS.map(function (s) { return s.id; });
  else if (A.mode === 'dept') secs = DB.SECTIONS.filter(function (s) { return s.dept === me.dept; }).map(function (s) { return s.id; });
  else if (A.mode === 'depts') secs = DB.SECTIONS.filter(function (s) { return A.depts.indexOf(s.dept) >= 0; }).map(function (s) { return s.id; });
  else if (A.mode === 'sems') secs = DB.SECTIONS.filter(function (s) { return A.sems.indexOf(s.sem) >= 0 && (me.role === 'principal' || s.dept === me.dept); }).map(function (s) { return s.id; });
  else secs = A.sections.slice();
  return secs.filter(function (s) { return allowed.indexOf(s) >= 0; });
}
function readAnnForm() {
  const A = UI.ann; if (!A) return;
  const g = function (id) { const e = $('#' + id); return e ? e.value : null; };
  if (g('ann-title') !== null) A.title = g('ann-title');
  if (g('ann-body') !== null) A.body = g('ann-body');
  if (g('ann-exp')) A.expires = g('ann-exp');
  if (g('ann-at')) A.at = g('ann-at');
}
function postAnnouncement() {
  readAnnForm();
  const me = meObj(), A = UI.ann, err = $('#ann-err');
  const secs = annTargets();
  if (!secs.length) { err.textContent = 'Pick who should get it.'; return; }
  if (!A.title.trim() || !A.body.trim()) { err.textContent = 'Add a title and a message.'; return; }
  if (A.schedule && A.at <= DB.now()) { err.textContent = 'Pick a time in the future to schedule it.'; return; }
  const inp = $('#ann-files'), files = inp ? Array.prototype.slice.call(inp.files) : [];
  const a = { from: me.id, aud: A.mode === 'college' ? { scope: 'college' } : { scope: 'sections', sections: secs }, title: A.title.trim(), body: A.body.trim(), urgent: A.urgent, pinned: A.pinned, expires: A.pinned ? A.expires : undefined, scheduled: A.schedule ? A.at : undefined, attach: files.map(function (f, i) { return { name: f.name, key: 'att/' + Date.now() + '/' + i }; }) };
  const finish = function () {
    try { DB.postAnn(a, me.name); } catch (e) { err.textContent = e.message; return; }
    toast(A.schedule ? 'Scheduled for ' + stWhen(A.at) : 'Posted to ' + secs.length + ' section' + (secs.length === 1 ? '' : 's') + '. Students see it now.');
    UI.ann = null; render();
  };
  if (files.length && window.caches) caches.open(FILE_CACHE).then(function (c) { return Promise.all(files.map(function (f, i) { return c.put(a.attach[i].key, new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream' } })); })); }).then(finish, finish);
  else finish();
}
function openAttachment(aid, i) {
  const a = DB.anns().concat(DB.allAnnsBy(ME.id || '')).filter(function (x) { return x.id === aid; })[0]; if (!a) return;
  const att = a.attach[i], name = typeof att === 'string' ? att : att.name;
  const show = function (b) { download(name, b); };
  if (typeof att === 'string' || !window.caches) { show(DB.sampleAttachment(name, a)); return; }
  caches.open(FILE_CACHE).then(function (c) { return c.match(att.key); }).then(function (r) { return r ? r.blob() : DB.sampleAttachment(name, a); }).then(show, function () { show(DB.sampleAttachment(name, a)); });
}

/* ---------- Marks entry ---------- */
function tMarks() {
  const me = meObj(), list = DB.teaching(me.id);
  if (!list.length) return '<div class="empty"><b>No classes in your list</b></div>';
  if (!UI.mSubj || !list.some(function (x) { return x.subj === UI.mSubj && x.section === UI.mSec; })) { UI.mSubj = list[0].subj; UI.mSec = list[0].section; }
  const F = DB.MARK_FIELDS, f = UI.mField, max = F[f][1];
  const rows = DB.sectionStudents(UI.mSec).map(function (st) {
    const v = DB.marksOf(st, UI.mSubj)[f];
    return '<tr><td class="num">' + st.roll + '</td><td>' + h(st.name) + '<div class="small faint">' + st.usn + '</div></td><td class="r"><input class="in sm num" type="number" min="0" max="' + max + '" step="0.5" data-usn="' + st.usn + '" value="' + (v === undefined ? '' : v) + '" aria-label="' + F[f][0] + ' for ' + h(st.name) + '"></td></tr>';
  }).join('');
  return '<div class="page-h"><div><h1>Marks</h1><p>Students and parents see published marks immediately.</p></div></div>' +
    '<section class="card"><div class="row wrapr" style="margin-bottom:14px"><select class="in" data-act="m-class" aria-label="Class">' + list.map(function (x) { const k = x.subj + '|' + x.section; return '<option value="' + k + '"' + (x.subj === UI.mSubj && x.section === UI.mSec ? ' selected' : '') + '>' + SUBJ[x.subj].short + ' · ' + secLabel(x.section) + '</option>'; }).join('') + '</select>' +
    '<select class="in" data-act="mfield" aria-label="Which marks">' + Object.keys(F).map(function (k) { return '<option value="' + k + '"' + (k === f ? ' selected' : '') + '>' + F[k][0] + ' (out of ' + F[k][1] + ')</option>'; }).join('') + '</select>' +
    '<span class="sp"></span><button class="btn pri" data-act="save-marks">' + ic('upload') + 'Publish</button></div>' +
    '<div class="tbl-wrap"><table class="tbl" id="marks-tbl"><thead><tr><th>Roll</th><th>Student</th><th class="r">Marks /' + max + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="small faint" style="margin-top:10px">Leave a box empty if the student hasn\'t taken it yet.</p></section>';
}

/* ---------- My class (class teachers) ---------- */
function spark(vals) {
  if (vals.length < 2) return '';
  const W = 90, H = 28, lo = 40, hi = 100;
  const pts = vals.map(function (v, i) { return (i / (vals.length - 1) * W).toFixed(1) + ',' + (H - (Math.max(lo, v) - lo) / (hi - lo) * H).toFixed(1); });
  const ty = (H - (MINP - lo) / (hi - lo) * H).toFixed(1);
  return '<svg class="spark" viewBox="0 0 90 28" aria-hidden="true"><line x1="0" x2="90" y1="' + ty + '" y2="' + ty + '"/><path d="M' + pts.join('L') + '"/></svg>';
}
function tMyClass() {
  const me = meObj(), sec = me.classOf;
  const list = DB.sectionStudents(sec).map(function (st) { const t = DB.tallyStudent(st); return { st: st, t: t, low: studentRows(st).filter(function (r) { return r.st === 'below'; }) }; }).sort(function (a, b) { return (a.t.pct || 0) - (b.t.pct || 0); });
  const risk = list.filter(function (x) { return x.t.pct < MINP || x.low.length; });
  const shown = UI.mFilter === 'all' ? list : risk;
  const fl = DB.flagsVisible(me, 'teacher');
  return '<div class="page-h"><div><h1>My class · ' + secLabel(sec) + '</h1><p>Weekly attendance trend, worst first. The dotted line is ' + MINP + '%.</p></div></div>' +
    (fl.length ? '<section class="card" style="margin-bottom:16px"><div class="card-h"><h2>' + ic('alert', 18) + ' Flags from mentors</h2><span class="sp"></span><span class="small muted">The HOD sees these too</span></div>' + flagList(fl, 'handler', 'No open flags') + '</section>' : '') +
    '<div class="grid g3" style="margin-bottom:16px"><div class="card kpi"><div class="k">Students</div><div class="v">' + list.length + '</div></div><div class="card kpi"><div class="k">Need attention</div><div class="v" style="color:var(--bad-text)">' + risk.length + '</div><div class="s">below ' + MINP + '% overall or in a subject</div></div><div class="card kpi"><div class="k">Class average</div><div class="v">' + pctTxt(DB.sectionSummary(sec).pct) + '</div></div></div>' +
    '<section class="card"><div class="card-h"><div class="seg"><button class="' + (UI.mFilter !== 'all' ? 'on' : '') + '" data-act="mfilter" data-v="risk">Needs attention (' + risk.length + ')</button><button class="' + (UI.mFilter === 'all' ? 'on' : '') + '" data-act="mfilter" data-v="all">Everyone</button></div></div><div class="sess-list">' +
    (shown.map(function (x) { return '<button class="mentee" data-act="stu-sheet" data-usn="' + x.st.usn + '"><span class="avatar">' + h(initials(x.st.name)) + '</span><span style="min-width:0"><b>' + h(x.st.name) + '</b><div class="small faint">' + x.st.usn + (x.low.length ? ' · low in ' + x.low.map(function (r) { return r.s.short; }).join(', ') : '') + '</div></span><span class="row">' + spark(DB.weeklyPct(x.st)) + '<span class="pill ' + statusFor(x.t.pct, x.low.length ? 0 : 5) + ' num">' + pctTxt(x.t.pct) + '</span></span></button>'; }).join('') || '<div class="empty"><b>All clear</b></div>') + '</div></section>';
}
function studentSheet(usn) {
  const st = DB.student(usn), t = DB.tallyStudent(st), rows = studentRows(st);
  return sheetHead(h(st.name), st.usn + ' · ' + secLabel(st.section)) +
    '<div class="row" style="margin-bottom:14px"><span class="bigval" style="font-size:36px">' + pctTxt(t.pct) + '</span><span class="muted small">overall · ' + t.att + ' of ' + t.held + ' classes</span></div>' +
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th><th class="r">Attended</th><th class="r">%</th><th class="r">Can miss</th></tr></thead><tbody>' +
    rows.map(function (r) { return '<tr><td><span class="row"><span class="dot" style="background:' + sc(r.s.id) + '"></span>' + h(r.s.short) + '</span></td><td class="r num">' + r.att + '/' + r.held + '</td><td class="r"><span class="pill ' + r.st + ' num">' + pctTxt(r.pct) + '</span></td><td class="r num">' + (r.bud < 0 ? '–' : r.bud) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    staffExtras(st);
}
function staffExtras(st) {
  const I = insightsOf(st), m = DB.mentorFor(st.usn);
  return '<p class="small muted" style="margin-top:12px">Mentor: <b>' + h(m ? m.name : '–') + '</b> · internals so far <b>' + (I.cieAvg === null ? '–' : I.cieAvg.toFixed(1)) + ' / 50</b>' + (I.weak.length ? ' · weak in ' + I.weak.map(function (w) { return w.s.short; }).join(', ') : '') + '</p>' +
    (I.notes.length && (ME.role === 'mentor' || ME.role === 'hod' || ME.role === 'principal') ? '<h3 style="margin:14px 0 6px">Mentor notes</h3>' + I.notes.map(function (n) { return '<div class="note-item"><div class="small faint">' + h(DB.staff(n.by) ? DB.staff(n.by).name : n.by) + ' · ' + stWhen(n.at) + '</div>' + h(n.text) + '</div>'; }).join('') : '') +
    (I.flags.length ? '<h3 style="margin:14px 0 6px">Flags</h3>' + I.flags.map(function (f) { return flagCard(f, (ME.role === 'hod' || (ME.role === 'teacher' && meObj().classOf === st.section)) ? 'handler' : 'view'); }).join('') : '');
}


/* ---------- Mentor ---------- */
const WEAK_CIE = 27.5; // internal marks below 55% of 50 count as weak
function insightsOf(st) {
  const t = DB.tallyStudent(st), rows = studentRows(st);
  const marks = DB.sectionSubjects(st.section).map(function (s) { const m = DB.marksOf(st, s.id), c = cieEstimate(m, 'same'); return { s: s, m: m, cie: c.cie }; });
  const known = marks.filter(function (x) { return x.cie !== null; });
  const cieAvg = known.length ? known.reduce(function (a, x) { return a + x.cie; }, 0) / known.length : null;
  const weak = known.filter(function (x) { return x.cie < WEAK_CIE; });
  const low = rows.filter(function (r) { return r.st === 'below'; });
  const w = DB.weeklyPct(st);
  const recent = w.slice(-3), early = w.slice(0, -3);
  const trend = recent.length && early.length ? recent.reduce(function (a, b) { return a + b; }, 0) / recent.length - early.reduce(function (a, b) { return a + b; }, 0) / early.length : 0;
  const missedDays = Object.keys(t.days).filter(function (d) { return t.days[d].att === 0; }).length;
  const flags = DB.flagsFor(st.usn), open = flags.filter(function (f) { return f.status !== 'resolved'; });
  const attention = t.pct < MINP || low.length > 0 || weak.length > 0 || trend < -8;
  return { t: t, rows: rows, marks: marks, cieAvg: cieAvg, weak: weak, low: low, weeks: w, trend: trend, missedDays: missedDays, flags: flags, open: open, notes: DB.mnotes(st.usn), attention: attention };
}
function insightLines(st, I) {
  const L = [];
  const who = firstName(st.name);
  if (I.t.pct < MINP) L.push(['bad', 'Overall attendance is ' + pctTxt(I.t.pct) + ', below the ' + MINP + '% minimum.']);
  I.low.forEach(function (r) { L.push(['bad', r.s.short + ' is at ' + pctTxt(r.pct) + '. ' + (r.bud >= 0 ? who + ' needs to attend the next ' + r.need + ' classes in a row.' : 'Even attending every class left, ' + who + ' can\'t reach ' + MINP + '%.')]); });
  I.rows.filter(function (r) { return r.st === 'edge'; }).forEach(function (r) { L.push(['warn', 'Little room in ' + r.s.short + ': only ' + Math.max(0, r.bud) + ' more class' + (r.bud === 1 ? '' : 'es') + ' can be missed this semester.']); });
  I.weak.forEach(function (x) { L.push(['warn', 'Weak internals in ' + x.s.short + ': ' + x.cie.toFixed(1) + ' / 50 so far' + (x.m.ia2 !== undefined && x.m.ia1 !== undefined ? ' (IA 1: ' + x.m.ia1 + ', IA 2: ' + x.m.ia2 + ')' : '') + '.']); });
  if (I.trend < -5) L.push(['warn', 'Attendance has fallen ' + Math.abs(I.trend).toFixed(0) + ' points over the last 3 weeks.']);
  else if (I.trend > 5) L.push(['ok', 'Attendance is up ' + I.trend.toFixed(0) + ' points over the last 3 weeks.']);
  if (I.missedDays >= 2) L.push(['warn', 'Missed ' + I.missedDays + ' whole days in the last 8 weeks.']);
  if (!L.length) L.push(['ok', 'Nothing to worry about: attendance and internals are both on track.']);
  return L;
}
function sparkBig(vals) {
  if (vals.length < 2) return '<p class="small faint">Not enough weeks yet.</p>';
  const W = 520, H = 110, lo = 40, hi = 100, pad = 6;
  const x = function (i) { return pad + i / (vals.length - 1) * (W - 2 * pad); }, y = function (v) { return pad + (H - 2 * pad) * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)); };
  const pts = vals.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); });
  return '<svg class="spark-big" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Weekly attendance: ' + vals.map(function (v) { return v.toFixed(0) + '%'; }).join(', ') + '"><line x1="0" x2="' + W + '" y1="' + y(MINP) + '" y2="' + y(MINP) + '"/><path d="M' + pts.join('L') + '"/>' + vals.map(function (v, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="4"><title>Week ' + (i + 1) + ': ' + v.toFixed(0) + '%</title></circle>'; }).join('') + '</svg><div class="row small faint" style="justify-content:space-between"><span>8 weeks ago</span><span>dotted line: ' + MINP + '%</span><span>this week</span></div>';
}
function mMentees(R) {
  if (R.arg) return mStudent(R.arg);
  const me = meObj();
  const list = DB.menteesOf(me.id).map(function (st) { return { st: st, I: insightsOf(st) }; }).sort(function (a, b) { return (b.I.open.length - a.I.open.length) || ((a.I.t.pct || 0) - (b.I.t.pct || 0)); });
  const need = list.filter(function (x) { return x.I.attention || x.I.open.length; });
  const flagged = list.filter(function (x) { return x.I.open.length; });
  const f = UI.mFilter || 'risk';
  const shown = f === 'all' ? list : f === 'flagged' ? flagged : need;
  const avg = function (fn) { const v = list.map(fn).filter(function (x) { return x !== null; }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; };
  return '<div class="page-h"><div><h1>Your mentees</h1><p>' + me.mentorOf.map(function (g) { return secLabel(g.section) + ', rolls ' + g.from + '–' + g.to; }).join(' · ') + '. Worst first; flagged students on top.</p></div></div>' +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Mentees</div><div class="v">' + list.length + '</div><div class="s">average attendance ' + pctTxt(avg(function (x) { return x.I.t.pct; })) + '</div></div>' +
    '<div class="card kpi"><div class="k">Below ' + MINP + '%</div><div class="v" style="color:var(--bad-text)">' + list.filter(function (x) { return x.I.t.pct < MINP || x.I.low.length; }).length + '</div><div class="s">overall or in a subject</div></div>' +
    '<div class="card kpi"><div class="k">Weak internals</div><div class="v" style="color:var(--warn-text)">' + list.filter(function (x) { return x.I.weak.length; }).length + '</div><div class="s">below ' + WEAK_CIE + ' / 50 in a subject</div></div>' +
    '<div class="card kpi"><div class="k">Open flags</div><div class="v">' + flagged.length + '</div><div class="s"><a href="#/mentor/flags">See all flags</a></div></div></div>' +
    '<section class="card"><div class="card-h"><div class="seg wrap"><button class="' + (f === 'risk' ? 'on' : '') + '" data-act="mfilter" data-v="risk">Need attention (' + need.length + ')</button><button class="' + (f === 'flagged' ? 'on' : '') + '" data-act="mfilter" data-v="flagged">Flagged (' + flagged.length + ')</button><button class="' + (f === 'all' ? 'on' : '') + '" data-act="mfilter" data-v="all">Everyone (' + list.length + ')</button></div></div><div class="sess-list">' +
    (shown.map(function (x) {
      const I = x.I, st = x.st;
      const chips = I.low.map(function (r) { return '<span class="pill below sm">' + h(r.s.short) + ' ' + pctTxt(r.pct, 0) + '</span>'; }).join('') + I.weak.map(function (w) { return '<span class="pill edge sm">' + h(w.s.short) + ' internals ' + w.cie.toFixed(0) + '/50</span>'; }).join('') + (I.trend < -8 ? '<span class="pill edge sm">trend ↓' + Math.abs(I.trend).toFixed(0) + '</span>' : '');
      return '<a class="mentee" href="#/mentor/mentees/' + st.usn + '"><span class="avatar">' + h(initials(st.name)) + '</span><span style="min-width:0"><b>' + h(st.name) + (I.open.length ? ' <span class="pill below sm">' + ic('alert', 11) + 'Flagged</span>' : '') + '</b><div class="small faint">' + st.usn + ' · ' + secLabel(st.section) + (I.notes.length ? ' · ' + I.notes.length + ' note' + (I.notes.length > 1 ? 's' : '') : '') + '</div>' + (chips ? '<div class="row wrapr" style="gap:4px;margin-top:4px">' + chips + '</div>' : '') + '</span>' +
        '<span class="m-stats">' + spark(I.weeks) + '<span class="m-num"><span class="pill ' + statusFor(I.t.pct, I.low.length ? 0 : 5) + ' num">' + pctTxt(I.t.pct) + '</span><span class="small faint num">CIE ' + (I.cieAvg === null ? '–' : I.cieAvg.toFixed(1)) + '/50</span></span></span></a>';
    }).join('') || '<div class="empty"><b>All clear</b>No mentees in this list.</div>') + '</div></section>';
}
function mStudent(usn) {
  const me = meObj(), st = DB.student(usn);
  if (!st || !DB.menteesOf(me.id).some(function (x) { return x.usn === st.usn; })) return '<div class="empty"><b>Not one of your mentees</b><a href="#/mentor/mentees">Back to mentees</a></div>';
  const I = insightsOf(st), ct = DB.classTeacherOf(st.section), hod = DB.hodOf(st.dept);
  const att = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th><th class="r">Attended</th><th class="r">%</th><th class="r">Can miss</th></tr></thead><tbody>' +
    I.rows.map(function (r) { return '<tr><td><span class="row"><span class="dot" style="background:' + sc(r.s.id) + '"></span>' + h(r.s.short) + '</span></td><td class="r num">' + r.att + '/' + r.held + '</td><td class="r"><span class="pill ' + r.st + ' num">' + pctTxt(r.pct) + '</span></td><td class="r num">' + (r.st === 'below' ? '<span class="bad-t small">attend ' + r.need + '</span>' : Math.max(0, r.bud)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  const cell = function (v, max) { return v === undefined || v === null || v === '' ? '<td class="r faint small">–</td>' : '<td class="r num">' + v + '<span class="faint small">/' + max + '</span></td>'; };
  const mk = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th><th class="r">IA 1</th><th class="r">IA 2</th><th class="r">Asg</th><th class="r">CIE</th></tr></thead><tbody>' +
    I.marks.map(function (x) { const weak = x.cie !== null && x.cie < WEAK_CIE; return '<tr><td><span class="row"><span class="dot" style="background:' + sc(x.s.id) + '"></span>' + h(x.s.short) + '</span></td>' + cell(x.m.ia1, 25) + cell(x.m.ia2, 25) + cell(x.m.asg, 10) + '<td class="r"><span class="pill ' + (x.cie === null ? '' : weak ? 'edge' : 'ok') + ' num">' + (x.cie === null ? '–' : x.cie.toFixed(1)) + '</span></td></tr>'; }).join('') + '</tbody></table></div>';
  const notes = I.notes.map(function (n) { return '<div class="note-item"><div class="small faint">' + h(DB.staff(n.by) ? DB.staff(n.by).name : n.by) + ' · ' + stWhen(n.at) + '</div>' + h(n.text) + '</div>'; }).join('');
  const prevS = DB.prevSems(st);
  return '<div class="page-h"><div><a href="#/mentor/mentees" class="small">' + ic('left', 13) + ' All mentees</a><h1 class="row" style="gap:12px"><span class="avatar" style="width:46px;height:46px;font-size:16px">' + h(initials(st.name)) + '</span>' + h(st.name) + '</h1><p>' + st.usn + ' · ' + secLabel(st.section) + ' · class teacher ' + h(ct ? ct.name : '–') + '</p></div></div>' +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Attendance</div><div class="v" style="color:' + (I.t.pct < MINP ? 'var(--bad-text)' : 'inherit') + '">' + pctTxt(I.t.pct) + '</div><div class="s">' + I.t.att + ' of ' + I.t.held + ' classes</div></div>' +
    '<div class="card kpi"><div class="k">Internals so far</div><div class="v">' + (I.cieAvg === null ? '–' : I.cieAvg.toFixed(1)) + '<small style="font-size:16px" class="faint"> / 50</small></div><div class="s">average across subjects</div></div>' +
    '<div class="card kpi"><div class="k">Subjects below ' + MINP + '%</div><div class="v">' + I.low.length + '</div><div class="s">' + (I.low.map(function (r) { return r.s.short; }).join(', ') || 'none') + '</div></div>' +
    '<div class="card kpi"><div class="k">Last SGPA</div><div class="v">' + (prevS.length ? prevS[prevS.length - 1].sgpa.toFixed(2) : '–') + '</div><div class="s">' + (prevS.length ? 'semester ' + prevS[prevS.length - 1].sem : 'no results yet') + '</div></div></div>' +
    '<section class="card" style="margin-bottom:16px"><div class="card-h"><h2>' + ic('spark', 18) + ' Insights</h2></div><ul class="insights">' + insightLines(st, I).map(function (l) { return '<li class="' + l[0] + '">' + h(l[1]) + '</li>'; }).join('') + '</ul></section>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Attendance</h2></div>' + att + '<h3 style="margin:16px 0 6px">Weekly trend</h3>' + sparkBig(I.weeks) + '</section>' +
    '<section class="card"><div class="card-h"><h2>Internal performance</h2></div>' + mk + '<p class="small faint" style="margin-top:8px">CIE is out of 50: IA tests (25) + assignment (10) + project or lab (15). Pending parts are assumed at the same rate. Below ' + WEAK_CIE + ' counts as weak.</p></section></div>' +
    '<div class="grid g2" style="margin-top:16px"><section class="card"><div class="card-h"><h2>' + ic('pen', 18) + ' Notes</h2><span class="sp"></span><span class="small muted">Staff only</span></div>' +
    '<textarea class="in" id="mnote-txt" rows="3" placeholder="e.g. Spoke to them after class; will attend the extra lab on Saturday"></textarea><div class="row" style="margin-top:8px"><span class="small faint">Visible to you, the HOD and the Principal. Never to the student or parents.</span><span class="sp"></span><button class="btn pri sm" data-act="mnote-add" data-usn="' + st.usn + '">Save note</button></div>' +
    '<div style="margin-top:10px">' + (notes || '<p class="small faint">No notes yet.</p>') + '</div></section>' +
    '<section class="card"><div class="card-h"><h2>' + ic('alert', 18) + ' Flag to class teacher &amp; HOD</h2></div>' +
    '<div class="row wrapr"><label class="fld" style="flex:1;min-width:160px"><span>About</span><select class="in" id="flag-cat">' + Object.keys(DB.FLAG_CATS).map(function (k) { return '<option value="' + k + '"' + ((I.low.length && k === 'attendance') || (!I.low.length && I.weak.length && k === 'marks') ? ' selected' : '') + '>' + DB.FLAG_CATS[k] + '</option>'; }).join('') + '</select></label>' +
    '<div class="fld"><span>How serious?</span><div class="seg"><label class="radio"><input type="radio" name="flag-level" value="concern" checked><span>Concern</span></label><label class="radio"><input type="radio" name="flag-level" value="urgent"><span>Urgent</span></label></div></div></div>' +
    '<textarea class="in" id="flag-txt" rows="3" style="margin-top:10px" placeholder="What is happening, and what you would like them to do"></textarea>' +
    '<div class="row" style="margin-top:8px"><span class="small faint">Goes to ' + h([ct, hod].filter(Boolean).map(function (x) { return x.name; }).join(' and ')) + '.</span><span class="sp"></span><button class="btn pri sm" data-act="flag-send" data-usn="' + st.usn + '">' + ic('alert', 14) + 'Send flag</button></div>' +
    (I.flags.length ? '<h3 style="margin:16px 0 8px">Flags on ' + h(firstName(st.name)) + '</h3>' + I.flags.map(function (f) { return flagCard(f, 'mentor'); }).join('') : '') + '</section></div>';
}
const FLAG_STATUS = { open: ['Open', 'below'], ack: ['Acknowledged', 'edge'], resolved: ['Resolved', 'ok'] };
function flagCard(f, mode) {
  const st = DB.student(f.usn), by = DB.staff(f.by), stat = FLAG_STATUS[f.status];
  const link = mode === 'mentor' ? '<a href="#/mentor/mentees/' + st.usn + '"><b>' + h(st.name) + '</b></a>' : '<button class="linkbtn" data-act="stu-sheet" data-usn="' + st.usn + '"><b>' + h(st.name) + '</b></button>';
  const actions = mode === 'handler'
    ? '<div class="flag-reply"><input class="in sm" id="fr-' + f.id + '" placeholder="Reply to ' + h(firstName(by.name)) + ' (optional)"><span class="row wrapr" style="gap:6px">' + (f.status === 'open' ? '<button class="btn sm" data-act="flag-upd" data-id="' + f.id + '" data-status="ack">Acknowledge</button>' : '') + (f.status !== 'resolved' ? '<button class="btn sm good" data-act="flag-upd" data-id="' + f.id + '" data-status="resolved">' + ic('check', 13) + 'Resolve</button>' : '<button class="btn sm ghost" data-act="flag-upd" data-id="' + f.id + '" data-status="open">Reopen</button>') + '<button class="btn sm ghost" data-act="flag-upd" data-id="' + f.id + '" data-status="">Reply</button></span></div>'
    : (mode === 'mentor' && f.status !== 'resolved' ? '<div class="flag-reply"><input class="in sm" id="fr-' + f.id + '" placeholder="Add a follow-up"><button class="btn sm ghost" data-act="flag-upd" data-id="' + f.id + '" data-status="">Send</button></div>' : '');
  return '<article class="flag ' + f.level + ' st-' + f.status + '" id="flag-' + f.id + '"><div class="flag-h">' + link + '<span class="small faint">' + st.usn + ' · ' + secLabel(st.section) + '</span><span class="sp"></span><span class="pill sm">' + DB.FLAG_CATS[f.cat] + '</span>' + (f.level === 'urgent' ? '<span class="pill below sm">Urgent</span>' : '') + '<span class="pill ' + stat[1] + ' sm">' + stat[0] + '</span></div>' +
    '<p>' + h(f.text) + '</p><div class="small faint">Flagged by ' + h(by.name) + ' (mentor) · ' + stWhen(f.at) + '</div>' +
    (f.updates.length ? '<div class="flag-thread">' + f.updates.map(function (u) { const w = DB.staff(u.by); return '<div><b>' + h(w ? w.name : u.by) + '</b> <span class="small faint">' + stWhen(u.at) + (u.status && u.status !== 'open' ? ' · marked ' + FLAG_STATUS[u.status][0].toLowerCase() : '') + '</span>' + (u.text ? '<div>' + h(u.text) + '</div>' : '') + '</div>'; }).join('') + '</div>' : '') + actions + '</article>';
}
function flagList(list, mode, empty) {
  const active = list.filter(function (f) { return f.status !== 'resolved'; }), done = list.filter(function (f) { return f.status === 'resolved'; });
  return (active.length ? active.map(function (f) { return flagCard(f, mode); }).join('') : '<div class="empty"><b>' + empty + '</b></div>') +
    (done.length ? '<details class="scheme" style="margin-top:12px"><summary>Resolved (' + done.length + ')</summary><div style="margin-top:10px">' + done.map(function (f) { return flagCard(f, mode); }).join('') + '</div></details>' : '');
}
function mFlags() {
  const me = meObj(), list = DB.flagsVisible(me, 'mentor');
  return '<div class="page-h"><div><h1>Flags you raised</h1><p>Each flag goes to the student\'s class teacher and the HOD. You can see when they acknowledge and resolve it.</p></div></div><section class="card">' + flagList(list, 'mentor', 'No open flags') + '</section>';
}
function hFlags() {
  const me = meObj(), list = DB.flagsVisible(me, 'hod');
  return '<div class="page-h"><div><h1>Flags from mentors</h1><p>Students in ' + me.dept + ' flagged by their mentors. The class teacher sees these too.</p></div></div><section class="card">' + flagList(list, 'handler', 'No open flags in the department') + '</section>';
}

/* ---------- HOD ---------- */
const HEAT_BINS = [[94, 'var(--heat5)', 'var(--ht5)'], [88, 'var(--heat4)', 'var(--ht4)'], [82, 'var(--heat3)', 'var(--ht3)'], [75, 'var(--heat2)', 'var(--ht2)'], [70, 'var(--heat1)', 'var(--ht1)'], [0, 'var(--heat0)', 'var(--ht0)']];
function heatStyle(p) { if (p === null) return ''; for (let i = 0; i < HEAT_BINS.length; i++) if (p >= HEAT_BINS[i][0]) return 'background:' + HEAT_BINS[i][1] + ';color:' + HEAT_BINS[i][2]; return ''; }
function heatLegend() { return '<div class="heat-legend"><span>Attendance</span><span>under 70%</span><span class="sw">' + HEAT_BINS.slice().reverse().map(function (b) { return '<i style="background:' + b[1] + '"></i>'; }).join('') + '</span><span>94%+</span><span style="margin-left:10px">' + ic('alert', 13) + ' below ' + MINP + '%</span></div>'; }
function heatCell(sm, tip, data) { return '<button class="cell" style="' + heatStyle(sm.pct) + '" data-act="heat" ' + data + ' data-tip="' + h(tip) + '" aria-label="' + h(tip) + '">' + (sm.pct === null ? '–' : sm.pct.toFixed(0)) + (sm.pct !== null && sm.pct < MINP ? '<span class="flag">' + ic('alert', 11) + '</span>' : '') + '</button>'; }
function hOverview() {
  const me = meObj(), dept = me.dept;
  const all = DB.groupSummary(dept, null);
  const d = DB.today();
  let total = 0, taken = 0;
  DB.SECTIONS.filter(function (s) { return s.dept === dept; }).forEach(function (sec) { DB.classesOn(sec.id, d).forEach(function (c) { if (!c.subj) return; total++; if (DB.sessionVersions(sec.id, d, c).length) taken++; }); });
  const grids = DB.SEMS.map(function (sem) {
    const subs = DB.SUBJECTS.filter(function (s) { return s.dept === dept && s.sem === sem; });
    const secs = DB.SECTIONS.filter(function (s) { return s.dept === dept && s.sem === sem; });
    let g = '<div class="hh"></div>' + subs.map(function (s) { return '<div class="hh">' + h(s.short) + '</div>'; }).join('') + '<div class="hh"><b>Overall</b></div>';
    secs.forEach(function (sec) {
      g += '<div class="rh">' + sec.label + '</div>';
      subs.concat([null]).forEach(function (s) {
        const sm = DB.sectionSummary(sec.id, s ? s.id : null);
        g += heatCell(sm, sec.label + ' · ' + (s ? s.short : 'all subjects') + ': ' + pctTxt(sm.pct) + ', ' + sm.below + ' of ' + sm.n + ' below ' + MINP + '%', 'data-sec="' + sec.id + '" data-sid="' + (s ? s.id : '') + '"');
      });
    });
    return '<section class="card"><div class="card-h"><h2>Semester ' + sem + '</h2><span class="sp"></span><span class="small muted">Tap a square for the students behind it</span></div><div style="overflow-x:auto"><div class="heat" style="grid-template-columns:auto repeat(' + (subs.length + 1) + ',minmax(48px,1fr));min-width:520px">' + g + '</div></div>' + heatLegend() + '</section>';
  }).join('');
  return '<div class="page-h"><div><h1>' + h(DB.DEPTS.filter(function (x) { return x.id === dept; })[0].name) + '</h1><p>' + DB.SECTIONS.filter(function (s) { return s.dept === dept; }).length + ' sections · as of ' + fmtDate(d) + '</p></div></div>' +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Department attendance</div><div class="v">' + pctTxt(all.pct) + '</div><div class="s">minimum ' + MINP + '%</div></div>' +
    '<div class="card kpi"><div class="k">Students below ' + MINP + '%</div><div class="v" style="color:var(--bad-text)">' + all.below + '</div><div class="s">of ' + all.n + '</div></div>' +
    '<div class="card kpi"><div class="k">Attendance taken today</div><div class="v">' + taken + ' / ' + total + '</div><div class="s">classes</div></div>' +
    '<div class="card kpi"><div class="k">Open flags from mentors</div><div class="v" style="color:var(--warn-text)">' + DB.flagsVisible(me, 'hod').filter(function (f) { return f.status === 'open'; }).length + '</div><div class="s"><a href="#/hod/flags">See flags</a></div></div></div>' +
    '<div class="stack">' + grids + '</div>';
}
function heatSheet(sec, sid) {
  const list = DB.sectionStudents(sec).map(function (st) {
    const t = DB.tallyStudent(st), p = sid ? t.per[sid] : { held: t.held, att: t.att, rem: t.rem };
    return { st: st, pct: p.held ? p.att / p.held * 100 : null, need: needToReach(p.att, p.held, MINP), bud: DB.budget(p.att, p.held, p.rem) };
  }).filter(function (x) { return x.pct !== null && x.pct < MINP; }).sort(function (a, b) { return a.pct - b.pct; });
  const title = secLabel(sec) + ' · ' + (sid ? SUBJ[sid].short : 'All subjects');
  UI.defaulters = { title: title, list: list };
  return sheetHead(h(title), list.length + ' student' + (list.length === 1 ? '' : 's') + ' below ' + MINP + '%, lowest first.') +
    (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Student</th><th class="r">%</th><th class="r">Attend next</th><th class="r">Recoverable</th></tr></thead><tbody>' +
      list.map(function (x) { return '<tr class="click" data-act="stu-sheet" data-usn="' + x.st.usn + '"><td>' + h(x.st.name) + '<div class="small faint">' + x.st.usn + '</div></td><td class="r"><span class="pill below num">' + pctTxt(x.pct) + '</span></td><td class="r num">' + x.need + '</td><td class="r">' + (x.bud >= 0 ? '<span class="pill ok">Yes</span>' : '<span class="pill below">No</span>') + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn sm" data-act="dl-def">' + ic('down', 14) + 'Download list (CSV)</button></div>' : '<div class="empty"><b>Nobody below ' + MINP + '%</b></div>');
}
function hTeachers() {
  const me = meObj();
  const people = DB.STAFF.filter(function (s) { return s.dept === me.dept && (s.role === 'teacher' || s.role === 'hod'); });
  return '<div class="page-h"><div><h1>Teachers\' subject lists</h1><p>Each teacher picks their own subjects and sections. Check them here and correct any mistakes, so nobody posts to a class they don\'t teach.</p></div></div>' +
    people.map(function (t) {
      const list = DB.teaching(t.id), def = DB.defaultTeaching(t.id).map(function (x) { return x.subj + '|' + x.section; });
      const odd = list.filter(function (x) { return def.indexOf(x.subj + '|' + x.section) < 0; });
      return '<section class="card" style="margin-bottom:12px"><div class="card-h"><span class="avatar">' + h(initials(t.name)) + '</span><div><b>' + h(t.name) + '</b><div class="small faint">' + (t.role === 'hod' ? 'HOD' : 'Teacher') + (t.classOf ? ' · class teacher of ' + secLabel(t.classOf) : '') + ' · ' + (DB.teachingConfirmed(t.id) ? 'confirmed' : 'not confirmed yet (from timetable)') + '</div></div><span class="sp"></span>' + (odd.length ? '<span class="pill edge">' + ic('alert', 12) + odd.length + ' not in the timetable</span>' : '<span class="pill ok">' + ic('check', 12) + 'Matches timetable</span>') + '<button class="btn sm" data-act="hod-edit" data-id="' + t.id + '">Correct</button></div>' +
        '<div class="row wrapr">' + list.map(function (x) { const bad = def.indexOf(x.subj + '|' + x.section) < 0; return '<span class="pill ' + (bad ? 'edge' : '') + '"><span class="dot" style="background:' + sc(x.subj) + ';width:8px;height:8px"></span>' + SUBJ[x.subj].short + ' ' + secLabel(x.section) + '</span>'; }).join('') + '</div></section>';
    }).join('');
}
function hodEditSheet(tid) {
  const t = DB.staff(tid), me = meObj();
  const cur = (UI.hodDraft && UI.hodDraft.tid === tid) ? UI.hodDraft.list : DB.teaching(tid).map(function (x) { return x.subj + '|' + x.section; });
  UI.hodDraft = { tid: tid, list: cur };
  const subs = DB.SUBJECTS.filter(function (s) { return s.dept === me.dept; });
  return sheetHead('Correct ' + h(t.name) + '\'s list', 'Tick the classes this teacher actually takes.') +
    '<div class="tbl-wrap"><table class="tbl"><tbody>' + subs.map(function (s) {
      const secs = DB.SECTIONS.filter(function (x) { return x.dept === s.dept && x.sem === s.sem; });
      return '<tr><td><b>' + h(s.short) + '</b> <span class="small faint">sem ' + s.sem + '</span></td>' + secs.map(function (x) { const k = s.id + '|' + x.id; return '<td><label class="tick"><input type="checkbox" data-act="hod-tick" data-k="' + k + '" ' + (cur.indexOf(k) >= 0 ? 'checked' : '') + '>' + x.letter + '</label></td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn pri" data-act="hod-save">Save list</button></div>';
}
function hTimetable() {
  const me = meObj();
  const secs = DB.SECTIONS.filter(function (s) { return s.dept === me.dept; });
  if (!SEC[UI.ttSec] || SEC[UI.ttSec].dept !== me.dept) UI.ttSec = secs[0].id;
  const sec = UI.ttSec, cur = DB.ttFor(sec, DB.today());
  let editor;
  if (UI.ttStep === 0) editor = '<button class="btn pri" data-act="tt-start">' + ic('pen') + 'Change this timetable</button>';
  else if (UI.ttStep === 1) editor = '<div class="steps"><span class="on">1 · Edit</span><span>2 · Preview</span><span>3 · Approval</span></div>' + ttGrid(UI.ttDraft, sec, { edit: true }) + '<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="tt-cancel">Cancel</button><span class="sp"></span><button class="btn pri" data-act="tt-preview">Preview changes ' + ic('right') + '</button></div>';
  else editor = '<div class="steps"><span class="done">1 · Edit</span><span class="on">2 · Preview</span><span>3 · Approval</span></div><p class="small muted" style="margin-bottom:8px">Outlined cells changed.</p>' + ttGrid(UI.ttDraft, sec, { compare: cur }) +
    '<div class="row wrapr" style="margin-top:12px"><button class="btn ghost" data-act="tt-back">Back to edit</button><span class="sp"></span><label class="small muted row">Takes effect from <input class="in sm" type="date" id="tt-from" min="' + addDays(DB.today(), 1) + '" max="' + RANGE_END + '" value="' + addDays(DB.today(), 1) + '"></label><button class="btn pri" data-act="tt-submit">Send to Principal</button></div>';
  const mine = DB.timetables().filter(function (t) { return SEC[t.section].dept === me.dept; }).slice().reverse();
  return '<div class="page-h"><div><h1>Timetables</h1><p>Edit a section\'s timetable, preview it, then the Principal approves it. Students get a notification when it changes.</p></div></div>' +
    '<section class="card"><div class="card-h"><div class="seg wrap">' + secs.map(function (x) { return '<button class="' + (sec === x.id ? 'on' : '') + '" data-act="tt-sec" data-v="' + x.id + '">' + x.label + '</button>'; }).join('') + '</div></div>' +
    (UI.ttStep ? '' : ttGrid(cur, sec)) + '<div style="margin-top:14px">' + editor + '</div></section>' +
    '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Submitted</h2></div>' + (mine.length ? '<div class="sess-list">' + mine.map(function (t) { return '<div class="sess" style="grid-template-columns:1fr auto"><span><b>' + secLabel(t.section) + '</b> · from ' + DB.fmtShort(t.from) + '<div class="small faint">' + stWhen(t.at) + ' · ' + h(t.by) + '</div></span><span class="pill ' + (t.status === 'approved' ? 'ok' : t.status === 'rejected' ? 'below' : 'edge') + '">' + (t.status === 'approved' ? 'Approved' : t.status === 'rejected' ? 'Sent back' : 'Waiting for Principal') + '</span></div>'; }).join('') + '</div>' : '<p class="small faint">Nothing submitted yet.</p>') + '</section>';
}

/* ---------- Principal ---------- */
function pCollege() {
  const all = DB.groupSummary(null, null);
  let grid = '<div class="hh"></div>' + DB.SEMS.map(function (s) { return '<div class="hh">Sem ' + s + '</div>'; }).join('') + '<div class="hh"><b>All</b></div>';
  DB.DEPTS.forEach(function (d) {
    grid += '<div class="rh">' + d.short + '</div>';
    DB.SEMS.concat([null]).forEach(function (sem) { const sm = DB.groupSummary(d.id, sem); grid += heatCell(sm, d.short + (sem ? ' semester ' + sem : ' all semesters') + ': ' + pctTxt(sm.pct) + ', ' + sm.below + ' of ' + sm.n + ' below ' + MINP + '%', 'data-dept="' + d.id + '" data-sem="' + (sem || '') + '"'); });
  });
  let sgrid = '<div class="hh"></div><div class="hh">Section A</div><div class="hh">Section B</div>';
  DB.DEPTS.forEach(function (d) { DB.SEMS.forEach(function (sem) { sgrid += '<div class="rh">' + d.short + ' ' + sem + '</div>'; ['A', 'B'].forEach(function (x) { const id = d.id + '-' + sem + x, sm = DB.sectionSummary(id); sgrid += heatCell(sm, secLabel(id) + ': ' + pctTxt(sm.pct) + ', ' + sm.below + ' of ' + sm.n + ' below ' + MINP + '%', 'data-sec="' + id + '" data-sid=""'); }); }); });
  return '<div class="page-h"><div><h1>' + h(DB.COLLEGE.name) + '</h1><p>Every branch and semester, coloured by attendance.</p></div></div>' +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">College attendance</div><div class="v">' + pctTxt(all.pct) + '</div><div class="s">' + all.n + ' students</div></div>' +
    '<div class="card kpi"><div class="k">Below ' + MINP + '%</div><div class="v" style="color:var(--bad-text)">' + all.below + '</div><div class="s">' + pctTxt(all.below / (all.n || 1) * 100) + ' of students</div></div>' +
    '<div class="card kpi"><div class="k">Announcements this week</div><div class="v">' + DB.anns().filter(function (a) { return (a.scheduled || a.created) >= addDays(DB.today(), -7); }).length + '</div></div>' +
    '<div class="card kpi"><div class="k">Approvals waiting</div><div class="v">' + DB.timetables().filter(function (t) { return t.status === 'pending'; }).length + '</div><div class="s"><a href="#/principal/approvals">Open approvals</a></div></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Branches × semesters</h2></div><div class="heat" style="grid-template-columns:auto repeat(3,minmax(64px,1fr))">' + grid + '</div>' + heatLegend() + '</section>' +
    '<section class="card"><div class="card-h"><h2>Sections</h2><span class="sp"></span><span class="small muted">Tap for students below ' + MINP + '%</span></div><div class="heat" style="grid-template-columns:auto repeat(2,minmax(64px,1fr))">' + sgrid + '</div></section></div>';
}
function pApprovals() {
  const list = DB.timetables().slice().reverse(), pending = list.filter(function (t) { return t.status === 'pending'; });
  return '<div class="page-h"><div><h1>Approvals</h1><p>Timetable changes sent by HODs.</p></div></div>' +
    (pending.length ? pending.map(function (t) {
      return '<section class="card" style="margin-bottom:16px"><div class="card-h"><h2>' + secLabel(t.section) + '</h2><span class="sp"></span><span class="pill edge">Waiting</span></div><p class="small muted" style="margin-bottom:10px">From ' + h(t.by) + ' · takes effect ' + fmtDate(t.from, true) + ' · outlined cells changed</p>' + ttGrid(t.grid, t.section, { compare: DB.ttFor(t.section, DB.today()) }) +
        '<div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn" data-act="tt-decide" data-id="' + t.id + '" data-ok="0">Send back</button><button class="btn good" data-act="tt-decide" data-id="' + t.id + '" data-ok="1">' + ic('check') + 'Approve</button></div></section>';
    }).join('') : '<section class="card"><div class="empty"><b>Inbox zero</b>No timetables waiting. Sign in as an HOD to send one.</div></section>') +
    (list.length > pending.length ? '<h3 style="margin:18px 0 8px">Decided</h3>' + list.filter(function (t) { return t.status !== 'pending'; }).map(function (t) { return '<div class="sess" style="grid-template-columns:1fr auto;margin-bottom:6px"><span><b>' + secLabel(t.section) + '</b> from ' + DB.fmtShort(t.from) + '<div class="small faint">' + h(t.decidedBy || '') + ' · ' + stWhen(t.decidedAt) + '</div></span><span class="pill ' + (t.status === 'approved' ? 'ok' : 'below') + '">' + (t.status === 'approved' ? 'Approved' : 'Sent back') + '</span></div>'; }).join('') : '');
}

/* ---------- College admin ---------- */
const SENSITIVE = /aadha?ar|address|father|mother|parent|guardian|income|caste|religion|category|blood|dob|birth|pan\b|bank|account/i;
const COLMAP = { usn: /^(usn|reg|register|roll\s*no|enrol)/i, name: /^(student\s*)?name|full\s*name/i, dept: /^(dept|department|branch)/i, sem: /^sem/i, section: /^(sec|section|class|div)/i };
function aRecords() {
  const q = UI.recQ.trim().toLowerCase();
  const all = DB.students().filter(function (s) { return !q || (s.name + ' ' + s.usn + ' ' + secLabel(s.section)).toLowerCase().indexOf(q) >= 0; });
  const st = function (s, who) { const a = DB.account(s.usn, who), l = DB.lockState(s.usn, who); return a ? '<span class="pill ' + (l.locked ? 'below' : 'ok') + ' sm" title="' + h('Set up ' + stWhen(a.at) + ' · ' + a.device) + '">' + (l.locked ? ic('lock', 11) + 'Locked' : ic('check', 11) + 'Set') + '</span>' : '<span class="pill sm">Not set up</span>'; };
  return '<div class="page-h"><div><h1>Students &amp; PINs</h1><p>' + DB.students().length + ' students. Reset a forgotten PIN here; students and parents can\'t reset it themselves.</p></div><span class="sp"></span><button class="btn pri" data-act="import">' + ic('upload') + 'Import from Excel / CSV</button></div>' +
    '<section class="card"><div class="search" style="margin-bottom:12px"><span>' + ic('search') + '</span><input class="in" type="search" placeholder="Search by name, USN or section" value="' + h(UI.recQ) + '" data-act="rec-search" aria-label="Search students"></div>' +
    '<div class="tbl-wrap" style="max-height:640px"><table class="tbl"><thead><tr><th>USN</th><th>Name</th><th>Section</th><th>Student PIN</th><th>Parent PIN</th><th class="r">Reset</th></tr></thead><tbody>' +
    all.slice(0, 120).map(function (s) { return '<tr><td class="mono small">' + s.usn + '</td><td>' + h(s.name) + (s.imported ? ' <span class="pill info sm">imported</span>' : '') + '</td><td>' + secLabel(s.section) + '</td><td>' + st(s, 'student') + '</td><td>' + st(s, 'parent') + '</td><td class="r"><button class="btn sm ghost" data-act="pin-reset" data-usn="' + s.usn + '" data-who="student">Student</button><button class="btn sm ghost" data-act="pin-reset" data-usn="' + s.usn + '" data-who="parent">Parent</button></td></tr>'; }).join('') +
    '</tbody></table></div>' + (all.length > 120 ? '<p class="small faint" style="margin-top:8px">Showing the first 120. Search to narrow down.</p>' : '') + '</section>';
}
function aBreaks() {
  const B = DB.batches();
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return '<div class="page-h"><div><h1>Break times &amp; batches</h1><p>Absence notifications go out at the end of each break and at the end of the day. Announcements and everything else go out at once. Holidays send nothing.</p></div></div>' +
    '<section class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Day</th><th>Morning</th><th>Lunch</th><th>End of day</th></tr></thead><tbody>' +
    days.map(function (dn, i) {
      const b = B[i] || [], end = b.filter(function (x) { return x >= 900; })[0];
      return '<tr><td><b>' + dn + '</b></td><td>' + hm(625) + '</td><td>' + hm(795) + '</td><td><select class="in sm" data-act="end-batch" data-d="' + i + '" aria-label="End of day batch for ' + dn + '"><option value="">None (1:15 is the last)</option><option value="900"' + (end === 900 ? ' selected' : '') + '>3:00 PM</option><option value="960"' + (end === 960 ? ' selected' : '') + '>4:00 PM</option><option value="1020"' + (end === 1020 ? ' selected' : '') + '>5:00 PM</option></select></td></tr>';
    }).join('') + '</tbody></table></div>' +
    '<ul class="tick-list" style="margin-top:12px"><li>10:25 carries absences marked since the previous day\'s last batch.</li><li>1:15 carries absences marked since 10:25; the end-of-day batch, those since 1:15.</li><li>Teachers can correct attendance until the day\'s last batch. A correction after it goes out at the next morning\'s 10:25 batch, with both times shown.</li></ul></section>';
}
function aCalendar() {
  const upcoming = [];
  for (let d = DB.today(); d <= RANGE_END; d = addDays(d, 1)) { const i = DB.dayInfo(d); if (i.type !== 'regular' && i.type !== 'noclass') upcoming.push([d, i]); }
  return '<div class="page-h"><div><h1>Academic calendar</h1><p>Mark holidays and special days. Students get a notification at once; holidays have no classes and no absence batches.</p></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Change a day</h2></div><div class="row wrapr"><input class="in" type="date" id="cal-d" min="' + DB.today() + '" max="' + RANGE_END + '" value="' + DB.nextClassDay(DB.today()) + '"><select class="in" id="cal-t"><option value="declared">Declared holiday</option><option value="holiday">Holiday</option><option value="event">College event</option><option value="regular">Regular class day</option></select></div>' +
    '<input class="in" id="cal-l" placeholder="Label, e.g. Heavy rain holiday" style="margin-top:8px;width:100%"><div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn pri" data-act="cal-save">Save and notify students</button></div></section>' +
    '<section class="card"><div class="card-h"><h2>Coming up</h2></div>' + upcoming.slice(0, 14).map(function (x) { return '<div class="sess" style="grid-template-columns:110px 1fr auto;margin-bottom:6px"><b>' + DB.fmtShort(x[0]) + '</b><span>' + h(x[1].label) + '</span>' + (x[1].custom ? '<button class="btn sm ghost" data-act="cal-undo" data-d="' + x[0] + '">Undo</button>' : '<span class="pill sm">' + h(TYPES[x[1].type].label) + '</span>') + '</div>'; }).join('') + '</section></div>' +
    '<div style="margin-top:16px">' + calendarCard(null) + '</div>';
}
function aStaff() {
  return '<div class="page-h"><div><h1>Staff</h1><p>Staff sign in with a college email and password. In the real app the college sets these up; demo passwords are shown here.</p></div></div>' +
    '<section class="card" style="padding:0"><div class="tbl-wrap" style="border:0"><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Demo password</th><th>Classes</th></tr></thead><tbody>' +
    DB.STAFF.map(function (s) { return '<tr><td><b>' + h(s.name) + '</b></td><td>' + ROLES[s.role].name + (s.dept ? ' · ' + s.dept : '') + (s.classOf ? '<div class="small faint">class teacher ' + secLabel(s.classOf) + '</div>' : '') + '</td><td class="mono small">' + h(s.email) + '</td><td class="mono small">' + h(s.password) + '</td><td class="small">' + (s.role === 'teacher' || s.role === 'hod' ? DB.teaching(s.id).length : '–') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
}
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
    body = '<label class="drop" id="drop"><input type="file" accept=".csv,.tsv,.txt" data-act="imp-file" hidden><p style="font-weight:700;font-size:16px;margin-bottom:6px">Drop a CSV file here, or tap to choose</p><p class="small muted">In Excel: File → Save As → <b>CSV (Comma delimited)</b>. The file is read in this browser only.</p></label>' +
      '<p class="small muted" style="margin:14px 0 6px">Or paste rows copied from Excel (with the heading row):</p><textarea class="in" rows="5" id="imp-paste" placeholder="USN,Name,Branch,Sem,Section&#10;4DT24CS201,Test Student,CSE,5,A"></textarea>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="imp-template">' + ic('down', 14) + 'Download a template</button><span class="sp"></span><button class="btn sm" data-act="imp-paste">Read pasted rows</button></div>';
  } else {
    const hd = I.head, map = {};
    Object.keys(COLMAP).forEach(function (k) { const i = hd.findIndex(function (x) { return COLMAP[k].test(x.trim()) && !SENSITIVE.test(x); }); if (i >= 0) map[k] = i; });
    const dropped = hd.filter(function (x) { return SENSITIVE.test(x); });
    const recs = I.rows.map(function (r) {
      const g = function (k) { return map[k] !== undefined ? (r[map[k]] || '').trim() : ''; };
      const dept = /^ec/i.test(g('dept')) ? 'ECE' : /^c/i.test(g('dept')) ? 'CSE' : '';
      const sem = +g('sem'), letter = g('section').toUpperCase().slice(-1);
      const section = dept + '-' + sem + letter;
      return { usn: g('usn').toUpperCase(), name: g('name'), dept: dept, sem: sem, section: SEC[section] ? section : '', roll: 0 };
    });
    const good = recs.filter(function (r) { return r.usn && r.name && r.section; }), bad = recs.length - good.length;
    I.good = good;
    body = '<div class="steps"><span class="done">1 · File read</span><span class="on">2 · Check</span><span>3 · Import</span></div>' +
      '<p style="margin-bottom:10px"><b>' + good.length + '</b> students ready' + (bad ? ', <b class="bad-t">' + bad + '</b> skipped (missing USN, name, or a branch/sem/section that doesn\'t exist)' : '') + '.</p>' +
      '<div class="small" style="margin-bottom:10px">' + Object.keys(map).map(function (k) { return '<span class="pill ok" style="margin:0 4px 4px 0">' + k + ' ← ' + h(hd[map[k]]) + '</span>'; }).join('') + '</div>' +
      (dropped.length ? '<div class="note-card" style="margin-bottom:10px">' + ic('shield', 15) + '<span><b>Left out for privacy:</b> ' + dropped.map(h).join(', ') + '. Present doesn\'t need these, so they are never stored.</span></div>' : '') +
      '<div class="tbl-wrap" style="max-height:240px"><table class="tbl"><thead><tr><th>USN</th><th>Name</th><th>Section</th></tr></thead><tbody>' + good.slice(0, 50).map(function (r) { return '<tr><td class="mono small">' + h(r.usn) + '</td><td>' + h(r.name) + '</td><td>' + secLabel(r.section) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="small faint" style="margin-top:8px">Imported students sign in with their USN and set their own PIN the first time.</p>' +
      '<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="imp-back">Start over</button><span class="sp"></span><button class="btn pri" data-act="imp-go" ' + (good.length ? '' : 'disabled') + '>Import ' + good.length + ' students</button></div>';
  }
  return sheetHead('Import students') + body;
}

