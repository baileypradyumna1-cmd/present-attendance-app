/* =====================================================================
   Present demo, part 4: quizzes, exams, fees, leave notes, doubts,
   feedback, attendance records and the staff inbox.
   ===================================================================== */

/* ---------- photos are shrunk on the phone before upload ---------- */
function compressImage(file, maxDim, quality) {
  return new Promise(function (resolve, reject) {
    if (!file || !/^image\//.test(file.type)) { reject(new Error('Not an image')); return; }
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      const k = Math.min(1, (maxDim || 1000) / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality || 0.7));
    };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Could not read the photo')); };
    img.src = url;
  });
}
function photoField(id, label) {
  const ph = UI.photos[id];
  return '<div class="fld"><span>' + label + '</span><label class="drop sm photo-drop">' + (ph ? '<img src="' + ph + '" alt="Selected photo">' : ic('photo') + ' Add a photo (optional)') + '<input type="file" accept="image/*" data-act="photo-pick" data-k="' + id + '" hidden></label>' + (ph ? '<button type="button" class="btn sm ghost" data-act="photo-clear" data-k="' + id + '">Remove photo</button>' : '') + '</div>';
}
function photoView(src, alt) { return src ? '<button class="thumb" data-act="photo-big" data-src="' + h(src) + '" aria-label="Open photo"><img src="' + h(src) + '" alt="' + h(alt || 'Photo') + '"></button>' : ''; }
function stackTable(head, rows, cls) {
  return '<div class="tbl-wrap"><table class="tbl stack ' + (cls || '') + '"><thead><tr>' + head.map(function (x) { return '<th class="' + (x[1] || '') + '">' + x[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr' + (r.attrs || '') + '>' + r.cells.map(function (c, i) { return '<td class="' + (head[i][1] || '') + '" data-label="' + h(head[i][0].replace(/<[^>]+>/g, '')) + '">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}
function fmtRange(a, b) { return DB.fmtShort(a) + (b && b !== a ? ' – ' + DB.fmtShort(b) : ''); }

/* =================================================================
   QUIZZES: students
   ================================================================= */
function quizStatus(q, st) {
  const s = DB.quizState(q), a = st ? DB.attemptOf(q, st.usn) : null, w = DB.quizWindow(q);
  if (a && a.submitted) return DB.resultsVisible(q, a) ? ['ok', 'Result ready'] : ['info', 'Submitted · results ' + stWhen(w.ends)];
  if (a && !a.submitted) return ['edge', 'In progress'];
  if (s === 'upcoming') return ['', 'Opens ' + stWhen(w.opens)];
  if (s === 'open') return ['info', 'Open now · start by ' + stTime(w.closes)];
  return ['below', 'Missed'];
}
function sQuizzes(R) {
  const st = viewer();
  if (R.arg) return parentBar() + quizPage(DB.quiz(R.arg), st);
  const list = DB.quizzesFor(st).sort(function (a, b) { return a.opensAt < b.opensAt ? 1 : -1; });
  return parentBar() + '<div class="page-h"><div><h1>Quizzes</h1><p>Practice, aptitude and placement tests from your teachers. They carry no credits and don\'t affect your internal marks.</p></div></div>' +
    (list.length ? '<div class="card-list">' + list.map(function (q) {
      const s = quizStatus(q, st), a = DB.attemptOf(q, st.usn), g = a && a.submitted && DB.resultsVisible(q, a) ? DB.grade(q, a.answers) : null;
      return '<a class="qz-item" href="#/' + ME.role + '/quizzes/' + q.id + '"><span class="qz-ic">' + ic('quiz', 22) + '</span><span class="qz-main"><b>' + h(q.title) + '</b><span class="small faint">' + h(DB.staff(q.by).name) + ' · ' + q.questions.length + ' questions · ' + q.settings.duration + ' min' + (q.settings.negative ? ' · −' + q.settings.negative + ' per wrong answer' : '') + '</span></span>' +
        (g ? '<span class="qz-score"><b>' + g.score + '</b><small>/ ' + g.max + '</small></span>' : '<span class="pill ' + s[0] + '">' + s[1] + '</span>') + '</a>';
    }).join('') + '</div>' : '<section class="card"><div class="empty"><b>No quizzes yet</b>Your teachers haven\'t set any.</div></section>');
}
function quizPage(q, st) {
  if (!q || q.sections.indexOf(st.section) < 0) return '<div class="empty"><b>Quiz not found</b><a href="#/' + ME.role + '/quizzes">Back to quizzes</a></div>';
  const back = '<a href="#/' + ME.role + '/quizzes" class="small">' + ic('left', 13) + ' All quizzes</a>';
  const s = DB.quizState(q), w = DB.quizWindow(q);
  let a = DB.attemptOf(q, st.usn);
  if (a && !a.submitted && a.startReal && DB.deadlineReal(q, a) <= Date.now()) { DB.submitAttempt(q, st.usn, true); a = DB.attemptOf(q, st.usn); }
  if (a && a.submitted) return back + quizResult(q, st, a);
  if (a && !a.submitted && ME.role === 'student') return quizRunner(q, st, a);
  const rules = '<ul class="tick-list"><li>' + q.questions.length + ' questions, ' + q.settings.duration + ' minutes from when you start. It submits by itself when time runs out.</li>' +
    '<li>Start any time between ' + stWhen(w.opens) + ' and ' + stTime(w.closes) + '. Everyone gets the full time.</li>' +
    (q.settings.negative ? '<li>Wrong answers lose ' + q.settings.negative + ' mark. Skipped questions lose nothing.</li>' : '<li>No negative marking.</li>') +
    '<li>Questions come in a different order for everyone' + (q.settings.parts ? ', grouped by section' : '') + '.</li><li>Answers save as you go. If the page reloads or the signal drops, you carry on where you left off.</li>' +
    '<li>Results ' + (q.settings.results === 'submit' ? 'right after you submit' : 'after ' + stWhen(w.ends)) + '. Switching to other apps or tabs is noted for your teacher.</li></ul>';
  let cta = '';
  if (ME.role === 'parent') cta = '<div class="note-card">' + ic('heart', 15) + '<span>Only the student can take quizzes. You\'ll see the result here once it\'s out.</span></div>';
  else if (s === 'upcoming') cta = '<div class="note-card">' + ic('clock', 15) + '<span>Opens ' + stWhen(w.opens) + '. Use the demo clock to move there.</span></div>';
  else if (s === 'open') cta = '<button class="btn pri big" data-act="qz-start" data-id="' + q.id + '">' + ic('right') + 'Start quiz</button>';
  else cta = '<div class="note-card bad">' + ic('alert', 15) + '<span>The start window closed at ' + stWhen(w.closes) + '.</span></div>';
  return back + '<section class="card qz-intro"><span class="pill info">' + h(q.purpose || 'Practice') + '</span><h1>' + h(q.title) + '</h1><p class="muted">Set by ' + h(DB.staff(q.by).name) + '</p>' + rules + cta + '</section>';
}
function quizRunner(q, st, a) {
  const order = a.order || q.questions.map(function (x) { return x.id; });
  const idx = Math.max(0, Math.min(order.length - 1, UI.qzIdx || 0));
  const qq = q.questions.filter(function (x) { return x.id === order[idx]; })[0];
  const v = a.answers[qq.id];
  const answered = order.filter(function (id) { const x = a.answers[id]; return x !== undefined && x !== '' && !(Array.isArray(x) && !x.length); }).length;
  const part = qq.topic.split(' - ')[0];
  let input;
  if (qq.type === 'number') input = '<label class="fld"><span>Your answer (a number)</span><input class="in qz-num" inputmode="decimal" id="qz-num" data-q="' + qq.id + '" value="' + h(v === undefined ? '' : v) + '" autocomplete="off"></label>';
  else input = '<div class="qz-opts" role="' + (qq.type === 'multi' ? 'group' : 'radiogroup') + '">' + qq.options.map(function (o, i) {
    const on = qq.type === 'multi' ? (v || []).indexOf(i) >= 0 : v === i;
    return '<button class="qz-opt ' + (on ? 'on' : '') + '" data-act="qz-pick" data-q="' + qq.id + '" data-i="' + i + '" role="' + (qq.type === 'multi' ? 'checkbox' : 'radio') + '" aria-checked="' + on + '"><span class="qz-l">' + String.fromCharCode(65 + i) + '</span><span>' + h(o) + '</span></button>';
  }).join('') + '</div>' + (qq.type === 'multi' ? '<p class="small faint">More than one answer can be right. Pick all that apply.</p>' : '');
  const pal = order.map(function (id, i) { const x = a.answers[id]; const done = x !== undefined && x !== '' && !(Array.isArray(x) && !x.length); return '<button class="pal ' + (done ? 'done' : '') + (i === idx ? ' cur' : '') + '" data-act="qz-go" data-i="' + i + '" aria-label="Question ' + (i + 1) + (done ? ', answered' : '') + '">' + (i + 1) + '</button>'; }).join('');
  return '<div class="qz-bar"><b class="qz-title">' + h(q.title) + '</b><span class="qz-timer" id="qz-timer" data-deadline="' + DB.deadlineReal(q, a) + '">' + ic('clock', 14) + '<span>--:--</span></span><span class="qz-saved" id="qz-saved">' + ic('check', 13) + 'Saved</span></div>' +
    '<div class="qz-prog"><i style="width:' + (answered / order.length * 100) + '%"></i></div><p class="small muted" style="margin:6px 2px 12px">' + answered + ' of ' + order.length + ' answered</p>' +
    '<section class="card qz-card">' + (q.settings.parts ? '<span class="pill sm">' + h(part) + '</span> ' : '') + '<span class="small faint">Question ' + (idx + 1) + ' of ' + order.length + '</span>' +
    '<h2 class="qz-q">' + h(qq.text) + '</h2>' + (qq.photo ? '<img class="qz-photo" src="' + qq.photo + '" alt="Picture for this question">' : '') + input + '</section>' +
    '<div class="qz-nav"><button class="btn" data-act="qz-go" data-i="' + (idx - 1) + '" ' + (idx ? '' : 'disabled') + '>' + ic('left') + 'Back</button><span class="sp"></span>' +
    (idx < order.length - 1 ? '<button class="btn pri" data-act="qz-go" data-i="' + (idx + 1) + '">Next ' + ic('right') + '</button>' : '<button class="btn good" data-act="qz-submit" data-id="' + q.id + '">' + ic('check') + 'Submit</button>') + '</div>' +
    '<details class="card pal-card"><summary>All questions · ' + answered + '/' + order.length + ' answered</summary><div class="pal-grid">' + pal + '</div><button class="btn good wide" data-act="qz-submit" data-id="' + q.id + '" style="margin-top:12px">' + ic('check') + 'Submit now</button></details>';
}
function quizResult(q, st, a) {
  const w = DB.quizWindow(q);
  if (!DB.resultsVisible(q, a)) return '<section class="card qz-intro"><h1>' + h(q.title) + '</h1><div class="note-card ok">' + ic('check', 15) + '<span><b>Submitted ' + stWhen(a.submitted) + (a.auto ? ' (time ran out)' : '') + '.</b> Results and answers come out ' + stWhen(w.ends) + ', after everyone has finished.</span></div></section>';
  const g = DB.grade(q, a.answers);
  const topics = Object.keys(g.topics).sort();
  return '<section class="card qz-result"><div class="qz-score-big"><span class="small muted">' + h(q.title) + '</span><b>' + g.score + '<small> / ' + g.max + '</small></b><span class="row wrapr" style="justify-content:center"><span class="pill ok">' + g.right + ' right</span><span class="pill below">' + g.wrong + ' wrong</span><span class="pill">' + g.skip + ' skipped</span>' + (q.settings.negative ? '<span class="pill sm">−' + q.settings.negative + ' per wrong</span>' : '') + '</span></div>' +
    '<div class="grid g2" style="margin-top:16px"><div><h3>Strong topics</h3><div class="row wrapr" style="margin-top:6px">' + (g.strong.map(function (t) { return '<span class="pill ok">' + h(t) + '</span>'; }).join('') || '<span class="small faint">None yet</span>') + '</div></div><div><h3>Work on these</h3><div class="row wrapr" style="margin-top:6px">' + (g.weak.map(function (t) { return '<span class="pill below">' + h(t) + '</span>'; }).join('') || '<span class="small faint">Nothing weak. Well done.</span>') + '</div></div></div>' +
    '<h3 style="margin:18px 0 8px">By topic</h3>' + topics.map(function (t) { const x = g.topics[t], p = x.right / x.n * 100; return '<div class="need wide"><span class="small" style="font-weight:600">' + h(t) + '</span><div class="bar"><i class="' + (p < 50 ? 'no' : p < 70 ? 'hard' : '') + '" style="width:' + p + '%"></i></div><span class="v">' + x.right + '/' + x.n + '</span></div>'; }).join('') + '</section>' +
    '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Answers</h2></div>' + q.questions.map(function (qq, i) {
      const r = DB.isRight(qq, a.answers[qq.id]);
      const fmt = function (v) { if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return '<i class="faint">skipped</i>'; if (qq.type === 'number') return h(v); return (Array.isArray(v) ? v : [v]).map(function (x) { return String.fromCharCode(65 + x) + ') ' + h(qq.options[x]); }).join(', '); };
      return '<div class="rev ' + (r === null ? 'skip' : r ? 'right' : 'wrong') + '"><span class="rev-n">' + (i + 1) + '</span><div><b>' + h(qq.text) + '</b><div class="small">Yours: ' + fmt(a.answers[qq.id]) + '</div>' + (r ? '' : '<div class="small good-t">Correct: ' + fmt(qq.answer) + '</div>') + '<span class="small faint">' + h(qq.topic) + '</span></div></div>';
    }).join('') + '</section>';
}
function tickQuizTimer() {
  const el = $('#qz-timer'); if (!el) return;
  const left = +el.dataset.deadline - Date.now();
  if (left <= 0) {
    const R = parseRoute(), q = DB.quiz(R.arg), st = meObj();
    if (q && st) { DB.submitAttempt(q, st.usn, true); toast('Time\'s up. Your answers were submitted.'); render(); }
    return;
  }
  const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
  el.querySelector('span').textContent = m + ':' + (s < 10 ? '0' : '') + s;
  el.classList.toggle('low', left < 120000);
}
setInterval(tickQuizTimer, 1000);
document.addEventListener('visibilitychange', function () {
  if (document.hidden && $('#qz-timer') && ME && ME.role === 'student') { const q = DB.quiz(parseRoute().arg); if (q) DB.noteTab(q, ME.usn); }
});
function flashSaved() {
  const el = $('#qz-saved'); if (!el) return;
  el.classList.add('saving'); el.lastChild.textContent = 'Saving…';
  setTimeout(function () { el.classList.remove('saving'); el.lastChild.textContent = 'Saved'; }, 150 + Math.random() * 300);
}

/* =================================================================
   QUIZZES: teachers and HODs
   ================================================================= */
function tQuizzes(R) {
  if (R.arg === 'new') return quizEditor();
  if (R.arg) return quizReportPage(DB.quiz(R.arg));
  const me = meObj(), list = DB.quizzesBy(me).sort(function (a, b) { return a.created < b.created ? 1 : -1; });
  return '<div class="page-h"><div><h1>Quizzes &amp; tests</h1><p>Practice, aptitude and placement training. No credits; CIE marks stay on the Marks screen.</p></div><span class="sp"></span><a class="btn pri" href="#/' + ME.role + '/quizzes/new">' + ic('pen') + 'New quiz</a></div>' +
    (list.length ? '<div class="card-list">' + list.map(function (q) {
      const r = DB.quizReport(q), st = DB.quizState(q);
      return '<a class="qz-item" href="#/' + ME.role + '/quizzes/' + q.id + '"><span class="qz-ic">' + ic('quiz', 22) + '</span><span class="qz-main"><b>' + h(q.title) + '</b><span class="small faint">' + q.sections.map(secLabel).join(', ') + ' · ' + q.questions.length + ' Qs · ' + (st === 'upcoming' ? 'opens ' + stWhen(q.opensAt) : st === 'open' ? 'open now' : st === 'closing' ? 'finishing' : 'closed') + '</span></span><span class="qz-score"><b>' + r.rows.length + '</b><small>/ ' + r.eligible + ' done</small></span></a>';
    }).join('') + '</div>' : '<section class="card"><div class="empty"><b>No quizzes yet</b>Create one from a question file.</div></section>');
}
function quizEditor() {
  const me = meObj(), allowed = DB.quizSections(me);
  if (!UI.qzDraft) { const t = DB.nowMin() + 30; UI.qzDraft = { title: '', purpose: 'Practice', sections: allowed.slice(0, 1), text: '', duration: 20, opensAt: DB.today() + 'T' + DB.hhmm(Math.min(1380, t - t % 5)), window: 10, negative: 0, parts: false, results: 'after' }; }
  const D = UI.qzDraft, parsed = DB.parseQuestions(D.text);
  const topics = {}; parsed.questions.forEach(function (q) { topics[q.topic] = (topics[q.topic] || 0) + 1; });
  const preview = parsed.questions.length ? '<div class="qz-preview">' + parsed.questions.map(function (q, i) {
    const ph = UI.photos['qz-' + q.id];
    return '<div class="qp"><span class="rev-n">' + (i + 1) + '</span><div style="min-width:0"><b>' + h(q.text) + '</b><div class="small faint">' + { single: 'One answer', multi: 'Several answers', number: 'Number answer' }[q.type] + ' · ' + h(q.topic) + ' · answer ' + (q.type === 'number' ? q.answer : (Array.isArray(q.answer) ? q.answer : [q.answer]).map(function (x) { return String.fromCharCode(65 + x); }).join(', ')) + '</div>' + (q.options.length ? '<div class="small">' + q.options.map(function (o, j) { return String.fromCharCode(65 + j) + ') ' + h(o); }).join(' · ') + '</div>' : '') + (ph ? '<img class="qp-photo" src="' + ph + '" alt="Question picture">' : '') + '</div><label class="btn sm ghost">' + ic('photo', 14) + (ph ? 'Change' : 'Photo') + '<input type="file" accept="image/*" data-act="photo-pick" data-k="qz-' + q.id + '" data-max="700" hidden></label></div>';
  }).join('') + '</div>' : '';
  return '<div class="page-h"><div><a href="#/' + ME.role + '/quizzes" class="small">' + ic('left', 13) + ' All quizzes</a><h1>New quiz</h1><p>Paste your question bank as text, check it, add photos if needed, choose the settings and publish.</p></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>1 · Questions</h2><span class="sp"></span><button class="btn sm ghost" data-act="qz-sample">Load a sample</button><label class="btn sm ghost">' + ic('upload', 14) + 'Open .txt<input type="file" accept=".txt,text/plain" data-act="qz-file" hidden></label></div>' +
    '<p class="small muted" style="margin-bottom:8px">One question per block: <span class="mono">Q:</span> question, options <span class="mono">A)</span> to <span class="mono">D)</span> (leave them out for a number answer), <span class="mono">Ans:</span> letter(s) or number, <span class="mono">Topic:</span> Area - Topic.</p>' +
    '<textarea class="in mono" id="qz-text" rows="12" placeholder="Q: A train covers 120 km in 2 hours. Its speed in km/h?&#10;A) 40  B) 50  C) 60  D) 70&#10;Ans: C&#10;Topic: Quant - Speed">' + h(D.text) + '</textarea>' +
    '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="qz-check">' + ic('check', 14) + 'Check questions</button><span class="small ' + (parsed.questions.length ? 'good-t' : 'faint') + '">' + parsed.questions.length + ' question' + (parsed.questions.length === 1 ? '' : 's') + ' read</span></div>' +
    (parsed.errors.length ? '<div class="note-card bad" style="margin-top:8px">' + ic('alert', 15) + '<span>' + parsed.errors.map(h).join('<br>') + '</span></div>' : '') +
    (Object.keys(topics).length ? '<div class="row wrapr" style="margin-top:10px">' + Object.keys(topics).map(function (t) { return '<span class="pill sm">' + h(t) + ' · ' + topics[t] + '</span>'; }).join('') + '</div>' : '') + preview + '</section>' +
    '<section class="card"><div class="card-h"><h2>2 · Settings</h2></div>' +
    '<label class="fld"><span>Title</span><input class="in" id="qz-title" value="' + h(D.title) + '" placeholder="e.g. Placement aptitude 3"></label>' +
    '<div class="fld" style="margin-top:10px"><span>Purpose</span><div class="seg wrap">' + ['Practice', 'Aptitude', 'Placement training'].map(function (p) { return '<button type="button" class="' + (D.purpose === p ? 'on' : '') + '" data-act="qz-purpose" data-v="' + p + '">' + p + '</button>'; }).join('') + '</div></div>' +
    '<div class="fld" style="margin-top:10px"><span>Sections</span><div class="row wrapr">' + allowed.map(function (s) { return '<label class="tick"><input type="checkbox" data-act="qz-sec" value="' + s + '" ' + (D.sections.indexOf(s) >= 0 ? 'checked' : '') + '>' + secLabel(s) + '</label>'; }).join('') + '</div></div>' +
    '<div class="set-grid"><label class="fld"><span>Duration (minutes)</span><input class="in" type="number" min="1" max="180" id="qz-dur" value="' + D.duration + '"></label>' +
    '<label class="fld"><span>Opens at</span><input class="in" type="datetime-local" id="qz-open" value="' + h(D.opensAt) + '"></label>' +
    '<label class="fld"><span>Start window (minutes)</span><input class="in" type="number" min="1" max="1440" id="qz-win" value="' + D.window + '"></label>' +
    '<label class="fld"><span>Negative marking</span><select class="in" id="qz-neg">' + [0, 0.25, 0.33, 0.5, 1].map(function (n) { return '<option value="' + n + '"' + (D.negative === n ? ' selected' : '') + '>' + (n ? '−' + n + ' per wrong answer' : 'None') + '</option>'; }).join('') + '</select></label></div>' +
    '<p class="small faint">The start window spreads 100 to 180 students over a few minutes; each still gets the full duration.</p>' +
    '<label class="tick" style="margin-top:10px"><input type="checkbox" id="qz-parts" ' + (D.parts ? 'checked' : '') + '><b>Group into sections</b><span class="small faint">by the part before " - " in each topic</span></label>' +
    '<div class="fld" style="margin-top:10px"><span>Show results and answers</span><div class="seg wrap"><button type="button" class="' + (D.results === 'after' ? 'on' : '') + '" data-act="qz-res" data-v="after">After the window closes</button><button type="button" class="' + (D.results === 'submit' ? 'on' : '') + '" data-act="qz-res" data-v="submit">Right after submitting</button></div></div>' +
    '<p class="lg-err" id="qz-err"></p><button class="btn pri wide" data-act="qz-publish">' + ic('upload') + 'Publish to ' + D.sections.length + ' section' + (D.sections.length === 1 ? '' : 's') + '</button></section></div>';
}
function readQuizForm() {
  const D = UI.qzDraft; if (!D) return;
  const g = function (id) { const e = $('#' + id); return e ? e.value : null; };
  if (g('qz-text') !== null) D.text = g('qz-text');
  if (g('qz-title') !== null) D.title = g('qz-title');
  if (g('qz-dur') !== null) D.duration = Math.max(1, +g('qz-dur') || 20);
  if (g('qz-open')) D.opensAt = g('qz-open');
  if (g('qz-win') !== null) D.window = Math.max(1, +g('qz-win') || 10);
  if (g('qz-neg') !== null) D.negative = +g('qz-neg');
  if ($('#qz-parts')) D.parts = $('#qz-parts').checked;
}
function publishQuiz() {
  readQuizForm();
  const D = UI.qzDraft, err = $('#qz-err'), parsed = DB.parseQuestions(D.text);
  if (!D.title.trim()) { err.textContent = 'Give the quiz a title.'; return; }
  if (!parsed.questions.length) { err.textContent = 'Add at least one question.'; return; }
  if (!D.sections.length) { err.textContent = 'Pick at least one section.'; return; }
  const qs = parsed.questions.map(function (q) { const ph = UI.photos['qz-' + q.id]; if (ph) q.photo = ph; return q; });
  try { DB.createQuiz({ title: D.title.trim(), purpose: D.purpose, sections: D.sections.slice(), questions: qs, opensAt: D.opensAt, settings: { duration: D.duration, window: D.window, negative: D.negative, parts: D.parts, results: D.results } }, ME.id); }
  catch (e) { err.textContent = e.message; return; }
  toast('Quiz published. Students are notified.'); UI.qzDraft = null; Object.keys(UI.photos).forEach(function (k) { if (k.indexOf('qz-') === 0) delete UI.photos[k]; });
  go('#/' + ME.role + '/quizzes');
}
function quizReportPage(q) {
  if (!q) return '<div class="empty"><b>Quiz not found</b></div>';
  const r = DB.quizReport(q), w = DB.quizWindow(q);
  UI.qzReport = { q: q, r: r };
  const topics = Object.keys(r.topics).sort(function (a, b) { return r.topics[a].right / r.topics[a].n - r.topics[b].right / r.topics[b].n; });
  const best = r.rows.length ? r.rows[0].g.score : null;
  const mins = function (a) { return Math.max(1, Math.round((DB.toMin(a.submitted.slice(11, 16)) - DB.toMin(a.started.slice(11, 16)) + (a.submitted.slice(0, 10) !== a.started.slice(0, 10) ? 1440 : 0)))); };
  return '<div class="page-h"><div><a href="#/' + ME.role + '/quizzes" class="small">' + ic('left', 13) + ' All quizzes</a><h1>' + h(q.title) + '</h1><p>' + q.sections.map(secLabel).join(', ') + ' · ' + q.questions.length + ' questions · ' + q.settings.duration + ' min · opens ' + stWhen(w.opens) + ', start by ' + stTime(w.closes) + (q.settings.negative ? ' · −' + q.settings.negative + ' per wrong' : '') + '</p></div><span class="sp"></span><button class="btn" data-act="qz-csv">' + ic('down') + 'Export (Excel CSV)</button></div>' +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Attempted</div><div class="v">' + r.rows.length + ' / ' + r.eligible + '</div></div><div class="card kpi"><div class="k">Average</div><div class="v">' + (r.avg === null ? '–' : r.avg.toFixed(1)) + '<small class="faint" style="font-size:16px"> / ' + q.questions.length + '</small></div></div><div class="card kpi"><div class="k">Highest</div><div class="v">' + (best === null ? '–' : best) + '</div></div><div class="card kpi"><div class="k">Questions to review</div><div class="v" style="color:var(--warn-text)">' + r.flagged.length + '</div><div class="s">more than half got them wrong</div></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Topic-wise average</h2><span class="sp"></span><span class="small muted">weakest first</span></div>' + (topics.length && r.rows.length ? topics.map(function (t) { const x = r.topics[t], p = x.right / x.n * 100; return '<div class="need wide"><span class="small" style="font-weight:600">' + h(t) + '</span><div class="bar"><i class="' + (p < 50 ? 'no' : p < 70 ? 'hard' : '') + '" style="width:' + p + '%"></i></div><span class="v">' + p.toFixed(0) + '%</span></div>'; }).join('') : '<p class="small faint">No attempts yet.</p>') + '</section>' +
    '<section class="card"><div class="card-h"><h2>' + ic('alert', 18) + ' Flagged questions</h2></div>' + (r.flagged.length ? r.flagged.map(function (f) { const n = f.right + f.wrong + f.skip; return '<div class="rev wrong"><span class="rev-n">' + (q.questions.indexOf(f.q) + 1) + '</span><div><b>' + h(f.q.text) + '</b><div class="small">' + Math.round((f.wrong + f.skip) / n * 100) + '% got it wrong or skipped · correct: ' + (f.q.type === 'number' ? f.q.answer : (Array.isArray(f.q.answer) ? f.q.answer : [f.q.answer]).map(function (x) { return String.fromCharCode(65 + x) + ') ' + h(f.q.options[x]); }).join(', ')) + '</div><span class="small faint">' + h(f.q.topic) + '</span></div></div>'; }).join('') : '<p class="small faint">None. No question was missed by more than half.</p>') + '</section></div>' +
    '<section class="card" style="margin-top:16px"><div class="card-h"><h2>Ranking</h2></div>' + (r.rows.length ? stackTable([['#', ''], ['Student', ''], ['Section', ''], ['Score', 'r'], ['Time', 'r'], ['Tab switches', 'r'], ['Weak topics', '']], r.rows.map(function (x, i) { return { attrs: ' class="click" data-act="qz-student" data-usn="' + x.st.usn + '"', cells: [i + 1, '<b>' + h(x.st.name) + '</b><div class="small faint">' + x.st.usn + '</div>', secLabel(x.st.section), '<b class="num">' + x.g.score + '</b>', mins(x.a) + ' min', x.a.tabs ? '<span class="pill edge sm">' + x.a.tabs + '</span>' : '0', x.g.weak.map(function (t) { return '<span class="pill below sm">' + h(t) + '</span>'; }).join(' ') || '<span class="faint small">–</span>'] }; })) : '<p class="small faint">No attempts yet.</p>') + '</section>';
}
function quizStudentSheet(usn) {
  const R = UI.qzReport, x = R.r.rows.filter(function (y) { return y.st.usn === usn; })[0]; if (!x) return '';
  return sheetHead(h(x.st.name), x.st.usn + ' · ' + secLabel(x.st.section) + ' · ' + R.q.title) +
    '<div class="bigval">' + x.g.score + '<small class="faint" style="font-size:20px"> / ' + x.g.max + '</small></div><p class="small muted">' + x.g.right + ' right · ' + x.g.wrong + ' wrong · ' + x.g.skip + ' skipped · ' + (x.a.tabs || 0) + ' tab switches</p>' +
    '<h3 style="margin:14px 0 6px">Strong</h3>' + (x.g.strong.map(function (t) { return '<span class="pill ok">' + h(t) + '</span> '; }).join('') || '<span class="small faint">–</span>') +
    '<h3 style="margin:14px 0 6px">Weak</h3>' + (x.g.weak.map(function (t) { return '<span class="pill below">' + h(t) + '</span> '; }).join('') || '<span class="small faint">–</span>');
}

/* =================================================================
   EXAMS: students see their timetable and hall ticket
   ================================================================= */
function sExams() {
  const st = viewer(), tt = DB.examTT(st.section), hl = DB.hallOf(st);
  const rows = tt.rows.slice().sort(function (a, b) { return a.date + a.time < b.date + b.time ? -1 : 1; });
  return parentBar() + '<div class="page-h"><div><h1>Exams</h1><p>' + h(tt.title) + ' for ' + secLabel(st.section) + '. New uploads and changes arrive as priority notifications.</p></div></div>' +
    (hl ? '<section class="hall"><div class="hall-l"><span class="small">Hall ticket</span><b class="mono">' + h(hl.no) + '</b><span>' + h(st.name) + ' · ' + st.usn + '</span></div><div class="hall-r"><span class="small">Room</span><b>' + h(hl.room) + '</b><span class="small">Seat</span><b class="seat-big">' + h(hl.seat) + '</b></div></section>' +
      '<div class="row wrapr" style="margin:10px 0 18px"><button class="btn" data-act="dl-hall">' + ic('down') + 'Download hall ticket</button><span class="small faint">Posted by ' + h(DB.staff(hl.by) ? DB.staff(hl.by).name : 'College office') + ' · ' + stWhen(hl.at) + (hl.changes && hl.changes.length ? ' · changed: ' + h(hl.changes.join(', ')) : '') + '</span></div>' : '<div class="note-card" style="margin-bottom:16px">' + ic('file', 15) + '<span>Your hall ticket hasn\'t been posted yet.</span></div>') +
    '<section class="card"><div class="card-h"><h2>Timetable</h2><span class="sp"></span><button class="btn sm" data-act="dl-examtt">' + ic('down', 14) + 'Download</button></div>' +
    stackTable([['Date', ''], ['Time', ''], ['Subject', '']], rows.map(function (r) { return { cells: ['<b>' + DB.fmtShort(r.date) + '</b>', h(r.time), '<span class="row"><span class="dot" style="background:' + sc(r.subj) + '"></span>' + h(SUBJ[r.subj].short) + ' · ' + h(SUBJ[r.subj].name) + '</span>'] }; })) +
    '<p class="small faint" style="margin-top:8px">Posted by ' + h(DB.staff(tt.by) ? DB.staff(tt.by).name : 'College office') + ' · ' + stWhen(tt.at) + (tt.version > 1 ? ' · version ' + tt.version : '') + '</p>' + (tt.changes && tt.changes.length ? '<div class="note-card" style="margin-top:8px">' + ic('alert', 15) + '<span><b>Changed:</b> ' + tt.changes.map(h).join('; ') + '</span></div>' : '') + '</section>';
}
function examPDF(st, kind) {
  const tt = DB.examTT(st.section), hl = DB.hallOf(st);
  if (kind === 'hall') return DB.makePDF('Hall ticket - ' + tt.title, ['Demo Institute of Technology', '', 'Name: ' + st.name, 'USN: ' + st.usn, 'Section: ' + secLabel(st.section), 'Hall ticket: ' + hl.no, 'Room: ' + hl.room + '    Seat: ' + hl.seat, '', 'Bring this ticket and your college ID card to every exam.'].concat(tt.rows.map(function (r) { return DB.fmtShort(r.date) + '  ' + r.time + '  ' + SUBJ[r.subj].short; })));
  return DB.makePDF(tt.title + ' timetable - ' + secLabel(st.section), ['Demo Institute of Technology', ''].concat(tt.rows.map(function (r) { return DB.fmtShort(r.date) + '   ' + r.time + '   ' + SUBJ[r.subj].short + ' - ' + SUBJ[r.subj].name; })));
}
/* class teacher (own section) or admin (any section) uploads */
function staffExams() {
  const me = meObj();
  const secs = me.role === 'admin' ? DB.SECTIONS.map(function (s) { return s.id; }) : [me.classOf];
  if (!UI.exSec || secs.indexOf(UI.exSec) < 0) UI.exSec = secs[0];
  const sec = UI.exSec, tt = DB.examTT(sec);
  if (!UI.exRows || UI.exRows.sec !== sec) UI.exRows = { sec: sec, rows: JSON.parse(JSON.stringify(tt.rows)) };
  const subs = DB.sectionSubjects(sec);
  const rows = UI.exRows.rows.map(function (r, i) { return '<tr><td data-label="Date"><input class="in sm" type="date" data-act="ex-row" data-i="' + i + '" data-k="date" value="' + r.date + '"></td><td data-label="Time"><input class="in sm" data-act="ex-row" data-i="' + i + '" data-k="time" value="' + h(r.time) + '"></td><td data-label="Subject"><select class="in sm" data-act="ex-row" data-i="' + i + '" data-k="subj">' + subs.map(function (s) { return '<option value="' + s.id + '"' + (s.id === r.subj ? ' selected' : '') + '>' + s.short + '</option>'; }).join('') + '</select></td><td class="r"><button class="btn sm ghost icon" data-act="ex-del" data-i="' + i + '" aria-label="Remove row">' + ic('x', 14) + '</button></td></tr>'; }).join('');
  const studs = DB.sectionStudents(sec);
  return '<div class="page-h"><div><h1>Exam documents</h1><p>Upload the exam timetable and hall tickets' + (me.role === 'admin' ? ' for any section' : ' for your class, ' + secLabel(sec)) + '. Each upload goes out at once as a priority notification that can\'t be muted.</p></div></div>' +
    (secs.length > 1 ? '<div class="chips-row">' + secs.map(function (s) { return '<button class="chip-btn ' + (s === sec ? 'on' : '') + '" data-act="ex-sec" data-v="' + s + '">' + secLabel(s) + '</button>'; }).join('') + '</div>' : '') +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Timetable · ' + h(tt.title) + '</h2><span class="sp"></span><span class="small muted">v' + (tt.version || 1) + ' · ' + stWhen(tt.at) + '</span></div>' +
    '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Date</th><th>Time</th><th>Subject</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="row wrapr" style="margin-top:10px"><button class="btn sm ghost" data-act="ex-add">' + ic('pen', 14) + 'Add a row</button><span class="sp"></span><button class="btn pri" data-act="ex-save">' + ic('upload') + 'Publish timetable</button></div><p class="small faint" style="margin-top:6px">If you change a date or time, students see exactly what changed.</p></section>' +
    '<section class="card"><div class="card-h"><h2>Hall tickets &amp; seats</h2><span class="sp"></span><button class="btn sm ghost" data-act="hall-template">' + ic('down', 14) + 'Current list (CSV)</button></div>' +
    '<p class="small muted" style="margin-bottom:8px">Import from Excel saved as CSV: <span class="mono">USN, Hall ticket, Room, Seat</span>. Each student sees only their own.</p>' +
    '<textarea class="in mono" id="hall-paste" rows="4" placeholder="USN,Hall ticket,Room,Seat&#10;' + (studs[0] ? studs[0].usn : '') + ',IT3-' + (studs[0] ? studs[0].usn : '') + ',Room 205,C-04"></textarea>' +
    '<div class="row wrapr" style="margin-top:8px"><label class="btn sm ghost">' + ic('upload', 14) + 'Open CSV<input type="file" accept=".csv,.txt" data-act="hall-file" hidden></label><span class="sp"></span><button class="btn sm pri" data-act="hall-import">Import and notify</button></div>' +
    '<div class="tbl-wrap" style="max-height:340px;margin-top:12px"><table class="tbl"><thead><tr><th>Student</th><th>Hall ticket</th><th>Room</th><th>Seat</th></tr></thead><tbody>' + studs.map(function (s) { const x = DB.hallOf(s); return '<tr><td>' + h(s.name) + '<div class="small faint mono">' + s.usn + '</div></td><td class="mono small">' + (x ? h(x.no) : '–') + '</td><td>' + (x ? h(x.room) : '–') + '</td><td><b>' + (x ? h(x.seat) : '–') + '</b></td></tr>'; }).join('') + '</tbody></table></div></section></div>';
}

/* =================================================================
   FEES
   ================================================================= */
function feeStatus(f) {
  if (f.paid >= f.amount) return ['ok', 'Paid'];
  if (f.due < DB.today()) return ['below', 'Overdue'];
  if (f.due <= addDays(DB.today(), 7)) return ['edge', 'Due soon'];
  return ['', 'Pending'];
}
function sFees() {
  const st = viewer(), fees = DB.feesOf(st), up = DB.feeUpdated();
  const tot = fees.reduce(function (a, f) { a.amount += f.amount; a.paid += f.paid; return a; }, { amount: 0, paid: 0 });
  return parentBar() + '<div class="page-h"><div><h1>Fees</h1><p>As fresh as the last upload from the accounts office.</p></div></div>' +
    '<div class="grid g3" style="margin-bottom:16px"><div class="card kpi"><div class="k">Total</div><div class="v">' + DB.money(tot.amount) + '</div></div><div class="card kpi"><div class="k">Paid</div><div class="v" style="color:var(--good-text)">' + DB.money(tot.paid) + '</div></div><div class="card kpi"><div class="k">Balance</div><div class="v" style="color:' + (tot.amount > tot.paid ? 'var(--bad-text)' : 'inherit') + '">' + DB.money(tot.amount - tot.paid) + '</div></div></div>' +
    '<section class="card">' + stackTable([['Fee head', ''], ['Amount', 'r'], ['Paid', 'r'], ['Balance', 'r'], ['Due', ''], ['Status', '']], fees.map(function (f) { const s = feeStatus(f); return { cells: ['<b>' + h(f.head) + '</b>', DB.money(f.amount), DB.money(f.paid), '<b>' + DB.money(f.amount - f.paid) + '</b>', DB.fmtShort(f.due), '<span class="pill ' + s[0] + '">' + s[1] + '</span>'] }; })) +
    '<p class="small muted" style="margin-top:10px">' + ic('clock', 13) + ' Updated ' + stWhen(up.at) + ' by ' + h(up.by) + '.</p>' +
    '<div class="note-card" style="margin-top:10px">' + ic('shield', 15) + '<span>If this differs from your accounts office receipt, the receipt is correct. Payments are made at the accounts office; online payment comes in a later version.</span></div></section>';
}
function feesStaff() {
  const me = meObj(), canUpload = me.role === 'admin' || me.role === 'accounts';
  const all = DB.students().filter(function (s) { return !s.imported; });
  const heads = {}; let billed = 0, paid = 0, overdue = 0;
  all.forEach(function (st) { let od = false; DB.feesOf(st).forEach(function (f) { const x = heads[f.head] || (heads[f.head] = { amount: 0, paid: 0 }); x.amount += f.amount; x.paid += f.paid; billed += f.amount; paid += f.paid; if (f.paid < f.amount && f.due < DB.today()) od = true; }); if (od) overdue++; });
  const up = DB.feeUpdated();
  const q = (UI.feeQ || '').trim().toLowerCase();
  const found = q ? DB.students().filter(function (s) { return (s.usn + ' ' + s.name).toLowerCase().indexOf(q) >= 0; }).slice(0, 8) : [];
  const P = UI.feePrev;
  return '<div class="page-h"><div><h1>Fees</h1><p>' + (canUpload ? 'Upload the Excel from the fee software (saved as CSV). Rows are matched by USN and fee head, with a preview before saving.' : 'Read-only view of fee collection across the college.') + '</p></div></div>' +
    '<div class="grid g4" style="margin-bottom:16px"><div class="card kpi"><div class="k">Billed</div><div class="v">' + DB.money(billed) + '</div><div class="s">' + all.length + ' students</div></div><div class="card kpi"><div class="k">Collected</div><div class="v" style="color:var(--good-text)">' + DB.money(paid) + '</div><div class="s">' + (paid / billed * 100).toFixed(1) + '%</div></div><div class="card kpi"><div class="k">Outstanding</div><div class="v" style="color:var(--bad-text)">' + DB.money(billed - paid) + '</div></div><div class="card kpi"><div class="k">Students overdue</div><div class="v">' + overdue + '</div><div class="s">updated ' + stWhen(up.at) + '</div></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>By fee head</h2></div>' + Object.keys(heads).map(function (k) { const x = heads[k], p = x.paid / x.amount * 100; return '<div class="need" style="grid-template-columns:130px 1fr 60px"><span class="small" style="font-weight:600">' + h(k) + '</span><div class="bar"><i style="width:' + p + '%"></i></div><span class="v">' + p.toFixed(0) + '%</span></div>'; }).join('') +
    '<div class="search" style="margin-top:16px"><span>' + ic('search') + '</span><input class="in" type="search" placeholder="Find a student by USN or name" value="' + h(UI.feeQ || '') + '" data-act="fee-search" aria-label="Find a student"></div>' +
    found.map(function (s) { const bal = DB.feesOf(s).reduce(function (a, f) { return a + f.amount - f.paid; }, 0); return '<button class="mini-item" data-act="fee-student" data-usn="' + s.usn + '"><span class="avatar" style="width:30px;height:30px;font-size:11px">' + h(initials(s.name)) + '</span><span><b>' + h(s.name) + '</b><span class="small faint">' + s.usn + ' · balance ' + DB.money(bal) + '</span></span></button>'; }).join('') + '</section>' +
    (canUpload ? '<section class="card"><div class="card-h"><h2>Upload</h2><span class="sp"></span><button class="btn sm ghost" data-act="fee-template">' + ic('down', 14) + 'Current data (CSV)</button></div>' +
      (!P ? '<label class="drop" id="fee-drop"><input type="file" accept=".csv,.txt" data-act="fee-file" hidden><b>Choose the CSV file</b><p class="small muted">Columns: USN, Fee head, Amount, Paid, Due date (YYYY-MM-DD)</p></label><p class="small muted" style="margin:10px 0 6px">Or paste rows:</p><textarea class="in mono" id="fee-paste" rows="4" placeholder="USN,Fee head,Amount,Paid,Due date&#10;4DT24CS001,Exam fee,3500,3500,2026-12-09"></textarea><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn sm" data-act="fee-read">Preview</button></div>'
        : '<div class="steps"><span class="done">1 · File read</span><span class="on">2 · Preview</span><span>3 · Save</span></div><p><b>' + P.p.ok.length + '</b> rows match · <b>' + P.p.changes.length + '</b> changes' + (P.p.unknown.length ? ' · <b class="bad-t">' + P.p.unknown.length + '</b> unknown USN' + (P.p.unknown.length > 1 ? 's' : '') : '') + (P.p.bad.length ? ' · <b class="bad-t">' + P.p.bad.length + '</b> rows with errors' : '') + '</p>' +
          '<div class="tbl-wrap" style="max-height:240px;margin-top:8px"><table class="tbl"><thead><tr><th>Student</th><th>Head</th><th class="r">Paid before</th><th class="r">Paid now</th></tr></thead><tbody>' + P.p.changes.slice(0, 40).map(function (c) { return '<tr><td class="mono small">' + c.usn + '</td><td>' + h(c.head) + '</td><td class="r">' + (c.before ? DB.money(c.before.paid) : 'new') + '</td><td class="r"><b>' + DB.money(c.after.paid) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
          (P.p.unknown.length ? '<p class="small bad-t" style="margin-top:6px">Not found: ' + P.p.unknown.slice(0, 6).map(function (r) { return h(r.usn); }).join(', ') + (P.p.unknown.length > 6 ? '…' : '') + '</p>' : '') +
          '<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="fee-cancel">Start over</button><span class="sp"></span><button class="btn pri" data-act="fee-save" ' + (P.p.ok.length ? '' : 'disabled') + '>Save and notify students</button></div>') +
      '<h3 style="margin:16px 0 6px">Upload log</h3>' + (DB.feeUploads().length ? DB.feeUploads().map(function (u) { return '<div class="note-item"><b>' + h(u.file) + '</b> · ' + u.rows + ' rows · ' + u.changed.length + ' payments recorded<div class="small faint">' + h(u.by) + ' · ' + stWhen(u.at) + '</div></div>'; }).join('') : '<p class="small faint">Last update ' + stWhen(up.at) + ' by ' + h(up.by) + ' (before this demo).</p>') + '</section>' : '') + '</div>';
}
function parseFeeRows(text) {
  const rows = parseCSV(text.replace(/^﻿/, ''));
  if (rows.length < 2) return [];
  const hd = rows[0].map(function (x) { return x.trim().toLowerCase(); });
  const col = function (re) { return hd.findIndex(function (x) { return re.test(x); }); };
  const c = { usn: col(/usn|reg/), head: col(/head|fee/), amount: col(/amount|total/), paid: col(/paid/), due: col(/due/) };
  return rows.slice(1).map(function (r) {
    let due = (r[c.due] || '').trim();
    const m = due.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (m) due = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return { usn: (r[c.usn] || '').trim().toUpperCase(), head: (r[c.head] || '').trim(), amount: +String(r[c.amount] || '').replace(/[^\d.]/g, ''), paid: +String(r[c.paid] || '').replace(/[^\d.]/g, ''), due: due };
  });
}

/* =================================================================
   LEAVE NOTES + DOUBTS (student "Requests" page)
   ================================================================= */
const LEAVE_STATUS = { pending: ['edge', 'Waiting for teacher'], confirmed: ['ok', 'Teacher-confirmed'], declined: ['below', 'Not confirmed'] };
const DOUBT_STATUS = { open: ['edge', 'Open'], answered: ['ok', 'Answered'], closed: ['', 'Closed'] };
function leaveCard(l, mode) {
  const st = DB.student(l.usn), s = LEAVE_STATUS[l.status];
  return '<article class="req" id="r-' + l.id + '"><div class="req-h">' + (mode === 'staff' ? '<b>' + h(st.name) + '</b><span class="small faint">' + st.usn + ' · ' + secLabel(st.section) + '</span>' : '<b>' + fmtRange(l.from, l.to) + '</b>') + '<span class="sp"></span><span class="pill ' + s[0] + ' sm">' + (l.status === 'confirmed' ? ic('check', 11) : '') + s[1] + '</span></div>' +
    (mode === 'staff' ? '<p class="small"><b>' + fmtRange(l.from, l.to) + '</b></p>' : '') + '<p>' + h(l.reason) + '</p>' + photoView(l.photo, 'Signed leave slip') +
    '<div class="small faint">To ' + h(DB.staff(l.teacher).name) + ' · sent ' + stWhen(l.at) + (l.decidedAt ? ' · ' + (l.status === 'confirmed' ? 'confirmed' : 'answered') + ' ' + stWhen(l.decidedAt) : '') + (l.note ? ' · "' + h(l.note) + '"' : '') + '</div>' +
    (mode === 'staff' && l.status === 'pending' ? '<div class="flag-reply"><input class="in sm" id="ln-' + l.id + '" placeholder="Note to the student (optional)"><button class="btn sm good" data-act="leave-ok" data-id="' + l.id + '">' + ic('check', 13) + 'Confirm</button><button class="btn sm ghost" data-act="leave-no" data-id="' + l.id + '">Can\'t confirm</button></div>' : '') + '</article>';
}
function doubtCard(d, mode) {
  const st = DB.student(d.usn), s = DOUBT_STATUS[d.status];
  return '<article class="req" id="r-' + d.id + '"><div class="req-h"><span class="dot" style="background:' + sc(d.subj) + '"></span><b>' + h(SUBJ[d.subj].short) + '</b>' + (mode === 'staff' ? '<span class="small">' + h(st.name) + ' · <span class="mono">' + st.usn + '</span> · ' + secLabel(st.section) + '</span>' : '<span class="small faint">to ' + h(DB.staff(d.teacher).name) + '</span>') + '<span class="sp"></span><span class="pill ' + s[0] + ' sm">' + s[1] + '</span></div>' +
    '<p>' + h(d.text) + '</p>' + photoView(d.photo, 'Photo with the doubt') + '<div class="small faint">Asked ' + stWhen(d.at) + '</div>' +
    (d.replies.length ? '<div class="flag-thread">' + d.replies.map(function (r) { return '<div><b>' + h(DB.staff(r.by) ? DB.staff(r.by).name : r.by) + '</b> <span class="small faint">' + stWhen(r.at) + '</span><div>' + h(r.text) + '</div></div>'; }).join('') + '</div>' : '') +
    (mode === 'staff' && d.status !== 'closed' ? '<div class="flag-reply"><input class="in sm" id="dr-' + d.id + '" placeholder="Type your answer"><button class="btn sm pri" data-act="doubt-reply" data-id="' + d.id + '">Send answer</button><button class="btn sm ghost" data-act="doubt-close" data-id="' + d.id + '">Close</button></div>' : '') +
    (mode === 'student' && d.status === 'answered' ? '<div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn sm ghost" data-act="doubt-close" data-id="' + d.id + '">' + ic('check', 13) + 'Mark as solved</button></div>' : '') + '</article>';
}
function sRequests() {
  const st = viewer(), mine = ME.role === 'student';
  const L = DB.leaves(function (l) { return l.usn === st.usn; }), D = DB.doubts(function (d) { return d.usn === st.usn; });
  return parentBar() + '<div class="page-h"><div><h1>Leave notes &amp; doubts</h1><p>Everything you need from a teacher, in one place. Teachers answer from their own inbox.</p></div></div>' +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>' + ic('pen', 18) + ' Doubts</h2><span class="sp"></span>' + (mine ? '<button class="btn sm pri" data-act="doubt-new">Ask a doubt</button>' : '') + '</div>' + (D.length ? D.map(function (d) { return doubtCard(d, mine ? 'student' : 'view'); }).join('') : '<p class="small faint">No doubts asked yet. Ask from here or from any subject page.</p>') + '</section>' +
    '<section class="card"><div class="card-h"><h2>' + ic('cal', 18) + ' Leave notes</h2><span class="sp"></span>' + (mine ? '<button class="btn sm pri" data-act="leave-new">New leave note</button>' : '') + '</div>' +
    '<div class="note-card" style="margin-bottom:10px">' + ic('alert', 15) + '<span>A leave note is a record only. It doesn\'t change attendance, and the official leave letter signed by the HOD or class teacher must still be handed in.</span></div>' +
    (L.length ? L.map(function (l) { return leaveCard(l, 'view'); }).join('') : '<p class="small faint">No leave notes yet.</p>') + '</section></div>';
}
function leaveSheet() {
  const st = meObj(), teachers = DB.teachersOfSection(st.section), ct = DB.classTeacherOf(st.section);
  if (ct && !teachers.some(function (t) { return t.id === ct.id; })) teachers.unshift(ct);
  return sheetHead('New leave note', 'For a leave you already have permission for. The teacher confirms it in the app.') +
    '<form data-form="leave" class="stack-form" novalidate><div class="row wrapr"><label class="fld" style="flex:1"><span>From</span><input class="in" type="date" name="from" value="' + DB.today() + '" required></label><label class="fld" style="flex:1"><span>To</span><input class="in" type="date" name="to" value="' + DB.today() + '" required></label></div>' +
    '<label class="fld"><span>Reason</span><textarea class="in" name="reason" rows="3" required placeholder="e.g. Fever; doctor advised two days\' rest"></textarea></label>' +
    '<label class="fld"><span>Teacher who gave permission</span><select class="in" name="teacher">' + teachers.map(function (t) { return '<option value="' + t.id + '"' + (ct && t.id === ct.id ? ' selected' : '') + '>' + h(t.name) + (ct && t.id === ct.id ? ' (class teacher)' : '') + '</option>'; }).join('') + '</select></label>' +
    photoField('leave', 'Photo of the signed leave slip') +
    '<label class="tick" style="align-items:flex-start"><input type="checkbox" name="ack" required><span class="small">I understand the official leave letter signed by the HOD or class teacher must still be submitted. This note is a record only, for a misplaced letter or one submitted later with prior permission.</span></label>' +
    '<p class="lg-err" id="leave-err"></p><button class="btn pri wide" type="submit">Send to teacher</button></form>';
}
function doubtSheet(sid) {
  const st = meObj(), subs = DB.sectionSubjects(st.section);
  if (!sid || !SUBJ[sid]) sid = subs[0].id;
  const teachers = DB.teachersOfSection(st.section), def = DB.teachersOf(sid, st.section)[0];
  return sheetHead('Ask a doubt', 'Goes to a teacher of your section. Your name, USN and section are added for you.') +
    '<form data-form="doubt" class="stack-form" novalidate><label class="fld"><span>Subject</span><select class="in" name="subj" data-act="doubt-subj">' + subs.map(function (s) { return '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + s.short + ' · ' + h(s.name) + '</option>'; }).join('') + '</select></label>' +
    '<label class="fld"><span>Teacher</span><select class="in" name="teacher">' + teachers.map(function (t) { return '<option value="' + t.id + '"' + (def && t.id === def.id ? ' selected' : '') + '>' + h(t.name) + (DB.teaches(t.id, sid, st.section) ? ' · teaches ' + SUBJ[sid].short : '') + '</option>'; }).join('') + '</select></label>' +
    '<label class="fld"><span>Your question</span><textarea class="in" name="text" rows="4" required placeholder="What are you stuck on?"></textarea></label>' + photoField('doubt', 'Photo (e.g. the problem in your notebook)') +
    '<p class="lg-err" id="doubt-err"></p><button class="btn pri wide" type="submit">Send</button></form>';
}

/* =================================================================
   FEEDBACK: anonymous, one per teacher per semester
   ================================================================= */
function sFeedback() {
  const st = viewer(), w = DB.fbWindow(st.dept);
  const teachers = DB.teachersOfSection(st.section);
  const head = parentBar() + '<div class="page-h"><div><h1>Feedback</h1><p>One response per teacher this semester. It\'s anonymous: teachers only see summaries, never your name.</p></div></div>';
  if (!w.open) return head + '<section class="card"><div class="empty"><b>The feedback window is closed</b>Your HOD opens it during the semester. You\'ll get a notification.</div></section>';
  if (ME.role === 'parent') return head + '<section class="card"><div class="empty"><b>Students give feedback</b>Parents can\'t see or send it.</div></section>';
  return head + '<div class="card-list">' + teachers.map(function (t) {
    const subs = DB.teaching(t.id).filter(function (x) { return x.section === st.section; }).map(function (x) { return SUBJ[x.subj].short; });
    if (DB.fbDone(st.usn, t.id)) return '<section class="card fb-card done"><div class="row"><span class="avatar">' + h(initials(t.name)) + '</span><div><b>' + h(t.name) + '</b><div class="small faint">' + subs.join(', ') + '</div></div><span class="sp"></span><span class="pill ok">' + ic('check', 12) + 'Sent anonymously</span></div></section>';
    return '<section class="card fb-card"><form data-form="feedback" data-tid="' + t.id + '"><div class="row"><span class="avatar">' + h(initials(t.name)) + '</span><div><b>' + h(t.name) + '</b><div class="small faint">' + subs.join(', ') + '</div></div></div>' +
      DB.FB_QS.map(function (q, j) { return '<div class="fb-q"><span>' + q + '</span><span class="stars" role="radiogroup" aria-label="' + q + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<label class="star"><input type="radio" name="q' + j + '" value="' + n + '" required><span>' + n + '</span></label>'; }).join('') + '</span></div>'; }).join('') +
      '<textarea class="in" name="comment" rows="2" placeholder="Anything else? (optional, anonymous)" style="margin-top:8px"></textarea><div class="row" style="margin-top:8px"><span class="small faint">1 = poor, 5 = excellent</span><span class="sp"></span><button class="btn pri sm" type="submit">Send</button></div></form></section>';
  }).join('') + '</div>';
}
function fbSummaryHtml(tid) {
  const s = DB.fbSummary(tid);
  if (s.n < 5) return '<p class="small faint">The summary appears once at least 5 students have responded, so nobody can be identified. ' + s.n + ' so far.</p>';
  const counts = {}; s.comments.forEach(function (c) { counts[c] = (counts[c] || 0) + 1; });
  return '<p class="small muted" style="margin-bottom:8px">' + s.n + ' responses · scale 1 to 5</p>' + DB.FB_QS.map(function (q, j) { return '<div class="need" style="grid-template-columns:150px 1fr 44px"><span class="small" style="font-weight:600">' + q + '</span><div class="bar"><i class="' + (s.avg[j] < 3 ? 'no' : s.avg[j] < 3.8 ? 'hard' : '') + '" style="width:' + (s.avg[j] / 5 * 100) + '%"></i></div><span class="v">' + s.avg[j].toFixed(1) + '</span></div>'; }).join('') +
    (s.comments.length ? '<h3 style="margin:14px 0 6px">Comments</h3>' + Object.keys(counts).map(function (c) { return '<div class="note-item">“' + h(c) + '”' + (counts[c] > 1 ? ' <span class="pill sm">×' + counts[c] + '</span>' : '') + '</div>'; }).join('') : '');
}
function tFeedback() {
  const me = meObj(), w = DB.fbWindow(me.dept);
  return '<div class="page-h"><div><h1>My feedback</h1><p>Anonymous student feedback for this semester. The window is ' + (w.open ? 'open' : 'closed') + '.</p></div></div><section class="card">' + fbSummaryHtml(me.id) + '</section>';
}
function hFeedback() {
  const me = meObj(), w = DB.fbWindow(me.dept);
  const people = DB.STAFF.filter(function (s) { return s.dept === me.dept && (s.role === 'teacher' || s.role === 'hod'); });
  return '<div class="page-h"><div><h1>Feedback · ' + me.dept + '</h1><p>Students send one anonymous response per teacher per semester.</p></div></div>' +
    '<section class="card" style="margin-bottom:16px"><div class="row wrapr"><span class="pill ' + (w.open ? 'ok' : '') + '">' + (w.open ? 'Open' : 'Closed') + '</span><span class="small muted">' + (w.open ? 'Opened' : 'Closed') + ' by ' + h(DB.staff(w.by).name) + ' · ' + stWhen(w.at) + '</span><span class="sp"></span><button class="btn ' + (w.open ? '' : 'pri') + '" data-act="fb-toggle">' + (w.open ? 'Close the window' : 'Open the window') + '</button></div></section>' +
    '<section class="card">' + stackTable([['Teacher', ''], ['Responses', 'r'], ['Clarity', 'r'], ['Overall', 'r'], ['', 'r']], people.map(function (t) { const s = DB.fbSummary(t.id); return { cells: ['<b>' + h(t.name) + '</b>', s.n, s.n ? s.avg[0].toFixed(1) : '–', s.n ? '<b>' + s.avg[3].toFixed(1) + '</b>' : '–', '<button class="btn sm ghost" data-act="fb-view" data-id="' + t.id + '">Details</button>'] }; })) + '</section>';
}

/* =================================================================
   ATTENDANCE RECORDS: every edit, and excused absences (pardons)
   ================================================================= */
function recordsView() {
  const me = meObj(), role = ME.role;
  const canPardon = role === 'hod' || role === 'principal' || role === 'admin';
  const inScope = function (sec, subj) { if (role === 'teacher') return DB.teaches(me.id, subj, sec); if (role === 'hod') return SEC[sec] && SEC[sec].dept === me.dept; return true; };
  const edits = DB.editRecords(function (e) { return inScope(e.section, e.subj); });
  const pds = DB.pardons(function (p) { return inScope(p.section, p.subj); });
  let pardonBox = '';
  if (canPardon) {
    const q = (UI.pdQ || '').trim().toLowerCase();
    const found = q ? DB.students().filter(function (s) { return (role !== 'hod' || s.dept === me.dept) && (s.usn + ' ' + s.name).toLowerCase().indexOf(q) >= 0; }).slice(0, 6) : [];
    const st = UI.pdUsn ? DB.student(UI.pdUsn) : null;
    pardonBox = '<section class="card" style="margin-bottom:16px"><div class="card-h"><h2>' + ic('heart', 18) + ' Excuse absences</h2><span class="sp"></span><span class="small muted">humanitarian grounds</span></div>' +
      '<p class="small muted" style="margin-bottom:8px">Excused absences are removed from the student\'s count. Every excuse is saved with your name and reason, so the record is never blank.</p>' +
      (st ? '<div class="usn-chip"><span class="avatar">' + h(initials(st.name)) + '</span><span><b>' + h(st.name) + '</b><span class="mono">' + st.usn + ' · ' + secLabel(st.section) + '</span></span><button class="btn sm ghost" data-act="pd-clear">Change</button></div>' +
        (function () { const abs = DB.absencesOf(st); return abs.length ? '<div class="pd-list">' + abs.map(function (a, i) { return '<label class="tick ' + (a.excused ? 'done' : '') + '"><input type="checkbox" data-pd="' + i + '" ' + (a.excused ? 'disabled checked' : '') + '><b>' + DB.fmtShort(a.date) + '</b> ' + h(SUBJ[a.subj].short) + ' · ' + hm(a.period.start) + (a.excused ? ' <span class="pill ok sm">excused</span>' : '') + '</label>'; }).join('') + '</div>' +
          '<input class="in" id="pd-reason" placeholder="Reason, e.g. bereavement in the family" style="margin-top:10px;width:100%"><div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn pri" data-act="pd-save">Excuse selected</button></div>' : '<p class="small faint" style="margin-top:8px">No absences in the last 8 weeks.</p>'; })()
        : '<div class="search"><span>' + ic('search') + '</span><input class="in" type="search" placeholder="Find the student by USN or name" value="' + h(UI.pdQ || '') + '" data-act="pd-search" aria-label="Find a student"></div>' + found.map(function (s) { return '<button class="mini-item" data-act="pd-pick" data-usn="' + s.usn + '"><span class="avatar" style="width:30px;height:30px;font-size:11px">' + h(initials(s.name)) + '</span><span><b>' + h(s.name) + '</b><span class="small faint">' + s.usn + ' · ' + secLabel(s.section) + '</span></span></button>'; }).join('')) + '</section>';
  }
  const name = function (u) { const s = DB.student(u); return s ? s.name : u; };
  return '<div class="page-h"><div><h1>Attendance records</h1><p>Every change to attendance after it was first published: who changed it, when, old and new value, and why. ' + (role === 'teacher' ? 'Showing your own classes.' : role === 'hod' ? 'Showing ' + me.dept + '.' : 'Showing the whole college.') + '</p></div></div>' + pardonBox +
    '<div class="grid g2"><section class="card"><div class="card-h"><h2>Edits</h2><span class="sp"></span><span class="small muted">' + edits.length + '</span></div>' +
    (edits.length ? edits.slice(0, 40).map(function (e) { return '<article class="req"><div class="req-h"><span class="dot" style="background:' + sc(e.subj) + '"></span><b>' + (e.subj ? h(SUBJ[e.subj].short) : '') + ' · ' + secLabel(e.section) + '</b><span class="small faint">' + DB.fmtShort(e.date) + ', period ' + e.period.label + '</span></div>' + e.changes.map(function (c) { return '<div class="small">' + h(name(c.usn)) + ': <s class="faint">' + c.from + '</s> → <b>' + c.to + '</b></div>'; }).join('') + '<div class="small" style="margin-top:4px">Reason: ' + (e.reason ? '“' + h(e.reason) + '”' : '<i class="faint">none given</i>') + '</div><div class="small faint">' + h(e.by) + ' · ' + stWhen(e.at) + '</div></article>'; }).join('') : '<p class="small faint">No edits yet.</p>') + '</section>' +
    '<section class="card"><div class="card-h"><h2>Excused absences</h2><span class="sp"></span><span class="small muted">' + pds.length + '</span></div>' +
    (pds.length ? pds.slice(0, 40).map(function (p) { return '<article class="req"><div class="req-h"><b>' + h(name(p.usn)) + '</b><span class="small faint">' + p.usn + '</span></div><div class="small">' + DB.fmtShort(p.date) + ' · ' + (p.subj ? h(SUBJ[p.subj].short) : '') + ' · period ' + DB.PER[p.pid].label + '</div><div class="small">Reason: “' + h(p.reason) + '”</div><div class="small faint">Excused by ' + h(DB.staff(p.by) ? DB.staff(p.by).name : p.by) + ' · ' + stWhen(p.at) + '</div></article>'; }).join('') : '<p class="small faint">None.</p>') + '</section></div>';
}

/* =================================================================
   STAFF INBOX: doubts, leave notes, flags, in one place
   ================================================================= */
function staffInboxView() {
  const me = meObj(), k = userKey(), items = DB.staffInbox(me, ME.role);
  const f = UI.sibF || 'all';
  const list = items.filter(function (i) { return f === 'all' || i.kind === f; });
  const unread = items.filter(function (i) { return !DB.isRead(k, i.id); }).length;
  setTimeout(function () { DB.markRead(k, list.map(function (i) { return i.id; })); syncBadge(); }, 2500);
  const kinds = [['all', 'All'], ['doubt', 'Doubts'], ['leave', 'Leave notes'], ['flag', 'Flags']];
  const card = function (i) {
    const fresh = !DB.isRead(k, i.id) ? ' unread' : '';
    if (i.kind === 'doubt') { const d = DB.doubts(function (x) { return x.id === i.ref; })[0]; return '<div class="sib' + fresh + '">' + doubtCard(d, 'staff') + '</div>'; }
    if (i.kind === 'leave') { const l = DB.leaves(function (x) { return x.id === i.ref; })[0]; return '<div class="sib' + fresh + '">' + leaveCard(l, 'staff') + '</div>'; }
    if (i.kind === 'flag') { const fl = DB.flagsAll().filter(function (x) { return x.id === i.ref; })[0]; return '<div class="sib' + fresh + '">' + (ME.role === 'mentor' ? '<p class="small" style="margin:0 0 6px"><b>' + h(i.title) + '</b></p>' : '') + flagCard(fl, ME.role === 'mentor' ? 'mentor' : 'handler') + '</div>'; }
    return '<div class="sib' + fresh + '"><article class="req"><div class="req-h">' + ic('heart', 15) + '<b>' + h(i.title) + '</b><span class="sp"></span><span class="small faint">' + stWhen(i.at) + '</span></div><p class="small">' + h(i.body) + '</p>' + (i.kind === 'feedback' ? '<a class="small" href="#/' + ME.role + '/feedback">See my feedback</a>' : '') + '</article></div>';
  };
  const open = items.filter(function (i) { return (i.kind === 'doubt' && i.status === 'open') || (i.kind === 'leave' && i.status === 'pending') || (i.kind === 'flag' && i.status === 'open' && ME.role !== 'mentor'); });
  return '<div class="page-h"><div><h1>Inbox</h1><p>' + (ME.role === 'mentor' ? 'Replies to the flags you raised.' : 'Doubts, leave notes' + (ME.role === 'hod' || me.classOf ? ' and flags from mentors' : '') + ', all in one place. ' + open.length + ' waiting for you.') + '</p></div></div>' +
    (ME.role !== 'mentor' ? '<div class="chips-row">' + kinds.map(function (x) { const n = x[0] === 'all' ? items.length : items.filter(function (i) { return i.kind === x[0]; }).length; return '<button class="chip-btn ' + (f === x[0] ? 'on' : '') + '" data-act="sib-filter" data-v="' + x[0] + '">' + x[1] + ' <span>' + n + '</span></button>'; }).join('') + '</div>' : '') +
    (list.length ? '<div class="card-list">' + list.map(card).join('') + '</div>' : '<section class="card"><div class="empty"><b>All caught up</b>Nothing here right now.</div></section>') + (unread ? '' : '');
}
