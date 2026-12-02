/* =====================================================================
   Present demo, part 4: clicks, forms, live updates and start-up.
   ===================================================================== */
const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip');
document.body.appendChild(tip);
document.addEventListener('mouseover', function (e) {
  const t = e.target.closest('[data-tip]');
  if (!t || !t.dataset.tip) { tip.classList.remove('on'); return; }
  tip.textContent = t.dataset.tip; tip.classList.add('on');
  const r = t.getBoundingClientRect();
  const x = Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2));
  const y = r.top - tip.offsetHeight - 8 < 8 ? r.bottom + 8 : r.top - tip.offsetHeight - 8;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
});
window.addEventListener('scroll', function () { tip.classList.remove('on'); }, { passive: true });

function rerenderBehind() {
  // re-render the page under an open sheet without closing it
  const sh = $('.sheet'), bg = $('.sheet-bg'), y = window.scrollY;
  if (sh) { sh.remove(); bg.remove(); }
  const R = parseRoute();
  if (ME && meObj() && R.role === ME.role) {
    const tabs = tabsFor(ME.role); if (!R.tab) R.tab = tabs[0][0];
    $('#app').innerHTML = header(R) + '<main class="wrap">' + (VIEWS[ME.role][R.tab] || VIEWS[ME.role][tabs[0][0]])(R) + '</main>' + footer(); after(R);
  }
  window.scrollTo(0, y);
  if (sh) { document.body.appendChild(bg); document.body.appendChild(sh); }
}
function rerenderKeepFocus(sel) {
  const ae = document.activeElement, pos = ae && ae.selectionStart, y = window.scrollY;
  render(); window.scrollTo(0, y);
  const el = $(sel); if (el) { el.focus(); try { if (pos !== undefined && pos !== null && el.setSelectionRange) el.setSelectionRange(pos, pos); } catch (e) { /* range not supported */ } }
}
function loginErr(msg) { UI.login.err = msg; render(); const f = $('.login-form input:not([disabled])'); if (f) f.focus(); }

document.addEventListener('click', function (e) {
  const seat = e.target.closest('.seat');
  if (seat && UI.take && !seat.disabled) { const m = UI.take.marks[seat.dataset.usn]; seat.style.transitionDelay = '0ms'; setSeat(seat, m === 'p' ? 'a' : 'p'); buzz(); updateCounts(); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
  switch (a) {
    /* sign-in */
    case 'pick': UI.login = { role: el.dataset.role, focus: true }; render(); setTimeout(function () { const p = $('.picker'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); break;
    case 'fill-usn': UI.login.usn = el.dataset.usn; UI.login.err = ''; UI.login.hint = null; UI.login.focus = true; render(); break;
    case 'lg-back': UI.login = { role: UI.login.role, typed: UI.login.usn, focus: true }; render(); break;
    case 'fill-login': $('#lg-email').value = el.dataset.email; $('#lg-pass').value = el.dataset.pass; $('#lg-err').textContent = ''; $('#lg-pass').focus(); break;
    case 'pw-toggle': { const i = $('#lg-pass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.textContent = show ? 'Hide' : 'Show'; el.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); break; }
    case 'signout': closeSheet(); signOut(); break;
    /* shell */
    case 'menu': case 'more': openSheet(menuSheet()); break;
    case 'account': openSheet(accountSheet()); break;
    case 'theme': { const t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; lsSet(LS_THEME, t); closeSheet(); render(); break; }
    case 'credits': closeSheet(); credits(); break;
    case 'cr-close': $('.credits').remove(); break;
    case 'cr-replay': $('.credits').remove(); credits(); break;
    case 'reset': if (confirm('Restore the starting demo data? This clears attendance taken, uploads, announcements, PINs and settings made in this demo.')) { DB.reset(); UI.take = null; UI.up = null; UI.ann = null; UI.setupDraft = null; toast('Demo data restored'); render(); } break;
    case 'clock': openSheet(clockSheet()); break;
    case 'clk-real': DB.setClock(null); refreshSheet(clockSheet()); rerenderBehind(); pushTick(); break;
    case 'clk-set': DB.setClock(+el.dataset.m); refreshSheet(clockSheet()); rerenderBehind(); pushTick(); break;
    case 'close': closeSheet(); break;
    case 'month': { const d = dateOf(UI.month + '-01'); d.setMonth(d.getMonth() + (+el.dataset.d)); UI.month = keyOf(d).slice(0, 7); render(); break; }
    /* walkthrough */
    case 'walk-open': closeSheet(); { const o = $('.offer'); if (o) o.remove(); } if (ME) openWalk(+(el.dataset.step || 0)); else toast('Sign in first; the guide runs on your first sign-in.'); break;
    case 'offer-x': el.closest('.offer').remove(); break;
    case 'ios-hide': lsSet('present.iosStripHidden', '1'); el.closest('.ios-strip').remove(); break;
    case 'walk-phone': UI.walk.phone = el.dataset.v; lsSet(LS_PHONE, el.dataset.v); drawWalk(); break;
    case 'walk-skip': closeWalk(); break;
    case 'walk-prev': UI.walk.step = Math.max(0, UI.walk.step - 1); drawWalk(); break;
    case 'walk-next': {
      const steps = walkSteps(), W = UI.walk;
      if (steps[W.step] === 'tour' && W.tour < 3) { W.tour++; drawWalk(); break; }
      if (W.step >= steps.length - 1) { closeWalk(); toast('All set. Replay the guide any time from the menu.'); break; }
      W.step++; drawWalk(); break;
    }
    case 'tour-go': UI.walk.tour = +el.dataset.i; drawWalk(); break;
    case 'ask-notify':
      if (typeof Notification === 'undefined') { toast('This browser can\'t show notifications'); break; }
      Notification.requestPermission().then(function (p) { if (p === 'granted') notify('Notifications are on', 'You\'ll hear from Present when something arrives.', 'hello'); if (UI.walk) drawWalk(); if ($('.sheet')) refreshSheet(muteSheet()); });
      break;
    case 'test-notify': notify('Test from Present', 'Notifications are working on this device.', 'test'); toast('Test notification sent'); break;
    case 'install': if (window.deferredInstall) { window.deferredInstall.prompt(); window.deferredInstall = null; } break;
    /* inbox */
    case 'ib-open': { const pb = el.closest('.push-banner'); if (pb) pb.remove(); closeSheet(); openInboxItem(el.dataset.id); break; }
    case 'ib-filter': UI.ibFilter = el.dataset.v; render(); break;
    case 'ib-readall': DB.markRead(userKey(), DB.inboxFor(meObj()).map(function (i) { return i.id; })); toast('All marked as read'); render(); break;
    case 'mute-open': openSheet(muteSheet()); break;
    /* subjects */
    case 'file-open': openFile(el.dataset.id); break;
    case 'file-offline': toggleOffline(el.dataset.id); if ($('.sheet')) closeSheet(); break;
    case 'ann-file': openAttachment(el.dataset.id, +el.dataset.i); break;
    /* targets */
    case 'tgt-mode': UI.tgtMode = el.dataset.v; render(); break;
    /* teacher */
    case 'setup-save': {
      const list = UI.setupDraft.map(function (k) { const p = k.split('|'); return { subj: p[0], section: p[1] }; });
      if (!list.length) { toast('Tick at least one class'); break; }
      DB.setTeaching(ME.id, list, meObj().name); UI.setupDraft = null; toast('Saved'); go('#/' + ME.role + '/classes'); break;
    }
    case 'setup-reset': UI.setupDraft = null; render(); break;
    case 'open-sess': UI.take = null; go('#/' + ME.role + '/classes/' + encodeURIComponent(el.dataset.key)); window.scrollTo(0, 0); break;
    case 'all-present': $$('.seat').forEach(function (s, i) { s.style.transitionDelay = ((i % 6) * 25 + Math.floor(i / 6) * 40) + 'ms'; setSeat(s, 'p'); }); buzz(); updateCounts(); break;
    case 'clear-marks': $$('.seat').forEach(function (s) { s.style.transitionDelay = '0ms'; setSeat(s, ''); }); updateCounts(); break;
    case 'publish': {
      const s = DB.findSession(el.dataset.key);
      if (!DB.canCorrect(s)) { toast('Corrections closed at the day\'s last batch'); break; }
      const absent = Object.keys(UI.take.marks).filter(function (u) { return UI.take.marks[u] === 'a'; });
      const was = DB.sessionVersions(s.section, s.date, s.c).length;
      const reason = $('#edit-reason') ? $('#edit-reason').value.trim() : '';
      if (was && !reason) { toast('Add a reason for the change. It goes in the edit record.'); $('#edit-reason').focus(); $('#edit-reason').classList.add('err'); break; }
      DB.saveSession(s, absent, meObj().name, reason); UI.take = null;
      const dl = DB.deliveryFor(DB.now()).at;
      toast((was ? 'Change saved and recorded. ' : 'Published · ' + absent.length + ' absent. ') + 'Students see it now; notifications go out at ' + stWhen(dl) + '.');
      go('#/' + ME.role + '/classes'); break;
    }
    case 'up-kind': readUpForm(); UI.up.kind = el.dataset.v; render(); break;
    case 'up-mod': readUpForm(); UI.up.module = +el.dataset.v; render(); break;
    case 'up-all': { readUpForm(); const list = DB.teaching(ME.id).filter(function (x) { return x.subj === UI.up.subj; }).map(function (x) { return x.section; }); UI.up.sections = list; render(); break; }
    case 'up-go': doUpload(); break;
    case 'up-cancel': UI.up = null; render(); break;
    case 'up-replace': {
      const f = DB.file(el.dataset.id);
      UI.up = { subj: f.subj, kind: f.kind, module: f.module || 1, title: f.title, due: f.due || addDays(DB.today(), 7), sections: f.sections.slice(), replace: f.id, note: f.note || '' };
      render(); window.scrollTo(0, 0); break;
    }
    case 'ann-mode': readAnnForm(); UI.ann.mode = el.dataset.v; render(); break;
    case 'ann-post': postAnnouncement(); break;
    case 'save-marks': {
      const me = meObj(), vals = {}, max = DB.MARK_FIELDS[UI.mField][1]; let bad = 0;
      $$('#marks-tbl input').forEach(function (i) {
        const v = i.value.trim(); i.style.borderColor = '';
        if (v === '') { vals[i.dataset.usn] = ''; return; }
        const n = Number(v); if (!isFinite(n) || n < 0 || n > max) { bad++; i.style.borderColor = 'var(--bad)'; return; }
        vals[i.dataset.usn] = n;
      });
      if (bad) { toast(bad + ' mark' + (bad > 1 ? 's are' : ' is') + ' outside 0–' + max + '. Fix the red boxes.'); break; }
      DB.saveMarks(UI.mSubj, UI.mSec, UI.mField, vals, me.name); toast('Published. Students and parents can see it now.'); break;
    }
    case 'mfilter': UI.mFilter = el.dataset.v; render(); break;
    case 'stu-sheet': openSheet(studentSheet(el.dataset.usn)); break;
    /* quizzes (students) */
    case 'qz-start': { const q = DB.quiz(el.dataset.id); DB.startAttempt(q, ME.usn); UI.qzIdx = 0; toast('Started. The timer is running.'); render(); window.scrollTo(0, 0); break; }
    case 'qz-pick': {
      const q = DB.quiz(parseRoute().arg), qq = q.questions.filter(function (x) { return x.id === el.dataset.q; })[0], i = +el.dataset.i;
      const a = DB.attemptOf(q, ME.usn); let v = a.answers[qq.id];
      if (qq.type === 'multi') { v = (v || []).slice(); const k = v.indexOf(i); if (k >= 0) v.splice(k, 1); else v.push(i); } else v = i;
      DB.saveAnswer(q, ME.usn, qq.id, v); const y = window.scrollY; render(); window.scrollTo(0, y); flashSaved(); buzz(); break;
    }
    case 'qz-go': { saveNumAnswer(); UI.qzIdx = +el.dataset.i; render(); const c = $('.qz-card'); if (c) c.scrollIntoView({ block: 'start' }); break; }
    case 'qz-submit': {
      saveNumAnswer();
      const q = DB.quiz(el.dataset.id), a = DB.attemptOf(q, ME.usn), left = q.questions.filter(function (x) { const v = a.answers[x.id]; return v === undefined || v === '' || (Array.isArray(v) && !v.length); }).length;
      if (!confirm(left ? left + ' question' + (left > 1 ? 's are' : ' is') + ' unanswered. Submit anyway?' : 'Submit your answers? You can\'t change them after this.')) break;
      DB.submitAttempt(q, ME.usn, false); toast('Submitted.'); render(); window.scrollTo(0, 0); break;
    }
    /* quizzes (staff) */
    case 'qz-sample': readQuizForm(); UI.qzDraft.text = DB.SAMPLE_Q1; if (!UI.qzDraft.title) UI.qzDraft.title = 'Aptitude practice 3'; render(); break;
    case 'qz-check': readQuizForm(); render(); toast(DB.parseQuestions(UI.qzDraft.text).questions.length + ' questions read'); break;
    case 'qz-purpose': readQuizForm(); UI.qzDraft.purpose = el.dataset.v; render(); break;
    case 'qz-res': readQuizForm(); UI.qzDraft.results = el.dataset.v; render(); break;
    case 'qz-publish': publishQuiz(); break;
    case 'qz-student': openSheet(quizStudentSheet(el.dataset.usn)); break;
    case 'qz-csv': {
      const R = UI.qzReport;
      download(R.q.title.replace(/\W+/g, '-').toLowerCase() + '-results.csv', csv([['Rank', 'USN', 'Name', 'Section', 'Score', 'Out of', 'Right', 'Wrong', 'Skipped', 'Tab switches', 'Strong topics', 'Weak topics']].concat(R.r.rows.map(function (x, i) { return [i + 1, x.st.usn, x.st.name, secLabel(x.st.section), x.g.score, x.g.max, x.g.right, x.g.wrong, x.g.skip, x.a.tabs || 0, x.g.strong.join('; '), x.g.weak.join('; ')]; }))));
      break;
    }
    /* exams */
    case 'dl-hall': download('hall-ticket-' + meObj().usn + '.pdf', examPDF(meObj(), 'hall')); break;
    case 'dl-examtt': download('exam-timetable-' + meObj().section + '.pdf', examPDF(meObj(), 'tt')); break;
    case 'ex-sec': UI.exSec = el.dataset.v; UI.exRows = null; render(); break;
    case 'ex-add': UI.exRows.rows.push({ date: '2026-12-21', time: '9:30 – 10:30', subj: DB.sectionSubjects(UI.exSec)[0].id }); render(); break;
    case 'ex-del': UI.exRows.rows.splice(+el.dataset.i, 1); render(); break;
    case 'ex-save': {
      const rows = UI.exRows.rows.filter(function (r) { return r.date && r.subj; });
      if (!rows.length) { toast('Add at least one exam'); break; }
      const ch = DB.setExamTT(UI.exSec, rows, ME.id); UI.exRows = null;
      toast('Published to ' + secLabel(UI.exSec) + (ch.length ? '. Students see what changed: ' + ch.length + ' change' + (ch.length > 1 ? 's' : '') : '') + '.'); render(); break;
    }
    case 'hall-template': download('hall-tickets-' + UI.exSec + '.csv', csv([['USN', 'Hall ticket', 'Room', 'Seat']].concat(DB.sectionStudents(UI.exSec).map(function (s) { const x = DB.hallOf(s) || {}; return [s.usn, x.no || '', x.room || '', x.seat || '']; })))); break;
    case 'hall-import': {
      const rows = parseCSV(($('#hall-paste').value || '').replace(/^\uFEFF/, '')).filter(function (r) { return r[0] && !/usn/i.test(r[0]); }).map(function (r) { return { usn: (r[0] || '').trim().toUpperCase(), no: (r[1] || '').trim(), room: (r[2] || '').trim(), seat: (r[3] || '').trim() }; });
      const bad = rows.filter(function (r) { const st = DB.student(r.usn); return !st || (ME.role !== 'admin' && st.section !== UI.exSec) || !r.no || !r.room || !r.seat; });
      const good = rows.filter(function (r) { return bad.indexOf(r) < 0; });
      if (!good.length) { toast(rows.length ? 'No valid rows. Check the USNs belong to ' + secLabel(UI.exSec) + '.' : 'Paste or open a CSV first'); break; }
      const n = DB.setHall(good, ME.id);
      toast(n + ' student' + (n === 1 ? '' : 's') + ' updated and notified' + (bad.length ? '; ' + bad.length + ' row' + (bad.length > 1 ? 's' : '') + ' skipped' : '')); render(); break;
    }
    /* fees */
    case 'fee-read': { const t = $('#fee-paste').value; if (!t.trim()) { toast('Paste the rows or open a file'); break; } const rows = parseFeeRows(t); UI.feePrev = { rows: rows, p: DB.previewFees(rows), file: 'pasted rows' }; render(); break; }
    case 'fee-cancel': UI.feePrev = null; render(); break;
    case 'fee-save': { const n = DB.applyFees(UI.feePrev.rows, UI.feePrev.file, ME.id); UI.feePrev = null; toast('Saved. ' + n + ' payment' + (n === 1 ? '' : 's') + ' recorded and students notified.'); render(); break; }
    case 'fee-template': download('fees-current.csv', csv([['USN', 'Fee head', 'Amount', 'Paid', 'Due date']].concat([].concat.apply([], DB.students().map(function (st) { return DB.feesOf(st).map(function (f) { return [st.usn, f.head, f.amount, f.paid, f.due]; }); }))))); break;
    case 'fee-student': {
      const st = DB.student(el.dataset.usn);
      openSheet(sheetHead(h(st.name), st.usn + ' · ' + secLabel(st.section)) + stackTable([['Head', ''], ['Amount', 'r'], ['Paid', 'r'], ['Due', ''], ['Status', '']], DB.feesOf(st).map(function (f) { const s = feeStatus(f); return { cells: [h(f.head), DB.money(f.amount), DB.money(f.paid), DB.fmtShort(f.due), '<span class="pill ' + s[0] + ' sm">' + s[1] + '</span>'] }; })));
      break;
    }
    /* leave notes, doubts, photos */
    case 'leave-new': delete UI.photos.leave; openSheet(leaveSheet()); break;
    case 'doubt-new': delete UI.photos.doubt; openSheet(doubtSheet(el.dataset.subj)); break;
    case 'photo-clear': { delete UI.photos[el.dataset.k]; const lab = el.parentNode.querySelector('.photo-drop'); if (lab) { lab.innerHTML = ic('photo') + ' Add a photo (optional)<input type="file" accept="image/*" data-act="photo-pick" data-k="' + el.dataset.k + '" hidden>'; } el.remove(); break; }
    case 'photo-big': openSheet(sheetHead('Photo') + '<img class="big-photo" src="' + h(el.dataset.src) + '" alt="Photo">'); break;
    case 'leave-ok': case 'leave-no': { const n = $('#ln-' + el.dataset.id); DB.decideLeave(el.dataset.id, a === 'leave-ok', ME.id, n ? n.value.trim() : ''); toast(a === 'leave-ok' ? 'Confirmed. The student sees "Teacher-confirmed".' : 'Marked as not confirmed'); render(); break; }
    case 'doubt-reply': { const t = $('#dr-' + el.dataset.id).value.trim(); if (!t) { toast('Type your answer first'); break; } DB.replyDoubt(el.dataset.id, t, 'answered', ME.id); toast('Answer sent to the student\'s inbox'); render(); break; }
    case 'doubt-close': DB.replyDoubt(el.dataset.id, '', 'closed', ME.id || ME.usn); toast('Closed'); render(); break;
    case 'sib-filter': UI.sibF = el.dataset.v; render(); break;
    /* feedback */
    case 'fb-toggle': { const me = meObj(), w = DB.fbWindow(me.dept); DB.setFbWindow(me.dept, !w.open, ME.id); toast(w.open ? 'Feedback window closed' : 'Feedback window opened. Students and teachers are told.'); render(); break; }
    case 'fb-view': openSheet(sheetHead(h(DB.staff(el.dataset.id).name), 'Anonymous student feedback') + fbSummaryHtml(el.dataset.id)); break;
    /* attendance records + pardons */
    case 'pd-pick': UI.pdUsn = el.dataset.usn; render(); break;
    case 'pd-clear': UI.pdUsn = null; render(); break;
    case 'pd-save': {
      const st = DB.student(UI.pdUsn), abs = DB.absencesOf(st);
      const items = $$('[data-pd]').filter(function (c) { return c.checked && !c.disabled; }).map(function (c) { return abs[+c.dataset.pd]; });
      const reason = $('#pd-reason').value.trim();
      if (!items.length) { toast('Tick the absences to excuse'); break; }
      if (!reason) { toast('A reason is needed; it is saved with the record'); $('#pd-reason').focus(); break; }
      if (!confirm('Excuse ' + items.length + ' absence' + (items.length > 1 ? 's' : '') + ' for ' + st.name + '? This is saved with your name and can\'t be hidden.')) break;
      DB.pardon(st.usn, items, reason, ME.id); toast('Excused and recorded'); render(); break;
    }
    /* mentor */
    case 'switch-role': closeSheet(); ME.role = el.dataset.role; lsSet(LS_SESSION, JSON.stringify(ME)); UI.mFilter = 'risk'; go('#/' + ME.role); window.scrollTo(0, 0); toast(ME.role === 'mentor' ? 'Mentor view' : 'Teacher view'); break;
    case 'mnote-add': { const t = $('#mnote-txt').value.trim(); if (!t) { toast('Write the note first'); break; } DB.addMNote(el.dataset.usn, t, ME.id); toast('Note saved'); rerenderKeepFocus('#mnote-txt'); break; }
    case 'flag-send': {
      const t = $('#flag-txt').value.trim(); if (!t) { toast('Say what the flag is about'); $('#flag-txt').focus(); break; }
      const lvl = ($('input[name=flag-level]:checked') || {}).value || 'concern', st = DB.student(el.dataset.usn);
      DB.addFlag({ usn: st.usn, cat: $('#flag-cat').value, level: lvl, text: t }, ME.id);
      const ct = DB.classTeacherOf(st.section), hod = DB.hodOf(st.dept);
      toast('Flag sent to ' + [ct, hod].filter(Boolean).map(function (x) { return x.name; }).join(' and ')); render(); break;
    }
    case 'flag-upd': {
      const inp = $('#fr-' + el.dataset.id), t = inp ? inp.value.trim() : '', status = el.dataset.status;
      if (!status && !t) { toast('Write a reply first'); if (inp) inp.focus(); break; }
      DB.updateFlag(el.dataset.id, status, t, ME.id);
      toast(status === 'resolved' ? 'Flag resolved. The mentor can see it.' : status === 'ack' ? 'Acknowledged. The mentor can see it.' : status === 'open' ? 'Flag reopened' : 'Reply sent');
      closeSheet(); render(); break;
    }
    /* HOD */
    case 'heat': openSheet(heatSheet(el.dataset.sec, el.dataset.sid || null)); break;
    case 'dl-def': { const D = UI.defaulters; download('below-' + MINP + '-' + D.title.replace(/\W+/g, '-').toLowerCase() + '.csv', csv([['USN', 'Name', 'Attendance %', 'Attend next to recover']].concat(D.list.map(function (x) { return [x.st.usn, x.st.name, x.pct.toFixed(1), x.need]; })))); break; }
    case 'hod-edit': UI.hodDraft = null; openSheet(hodEditSheet(el.dataset.id)); break;
    case 'hod-save': DB.setTeaching(UI.hodDraft.tid, UI.hodDraft.list.map(function (k) { const p = k.split('|'); return { subj: p[0], section: p[1] }; }), meObj().name); toast('List corrected'); closeSheet(); render(); break;
    case 'tt-sec': UI.ttSec = el.dataset.v; UI.ttStep = 0; render(); break;
    case 'tt-start': UI.ttDraft = JSON.parse(JSON.stringify(DB.ttFor(UI.ttSec, DB.today()))); UI.ttStep = 1; render(); break;
    case 'tt-back': UI.ttStep = 1; render(); break;
    case 'tt-cancel': UI.ttStep = 0; render(); break;
    case 'tt-preview': UI.ttStep = 2; render(); break;
    case 'tt-submit': DB.submitTimetable(UI.ttSec, UI.ttDraft, $('#tt-from').value || addDays(DB.today(), 1), meObj().name); UI.ttStep = 0; toast('Sent to the Principal'); render(); break;
    case 'tt-decide': DB.decideTimetable(el.dataset.id, el.dataset.ok === '1', meObj().name); toast(el.dataset.ok === '1' ? 'Approved. Students in that section are notified.' : 'Sent back to the HOD'); render(); break;
    /* admin */
    case 'pin-reset': { const st = DB.student(el.dataset.usn), who = el.dataset.who; if (confirm('Reset the ' + who + ' PIN for ' + st.name + ' (' + st.usn + ')? They set a new PIN at their next sign-in.')) { DB.resetPin(st.usn, who, meObj().name); toast(who === 'parent' ? 'Parent PIN reset' : 'Student PIN reset'); render(); } break; }
    case 'cal-save': { const d = $('#cal-d').value, t = $('#cal-t').value, l = $('#cal-l').value.trim(); if (!d) break; DB.setDay(d, t === 'regular' ? null : t, l, ME.id); toast('Saved. Students are notified.'); render(); break; }
    case 'cal-undo': DB.setDay(el.dataset.d, null, '', ME.id); render(); break;
    case 'import': UI.imp = {}; openSheet(importSheet()); bindDrop(); break;
    case 'imp-template': download('present-students-template.csv', 'USN,Name,Branch,Sem,Section\n4DT24CS201,Example Student,CSE,5,A\n'); break;
    case 'imp-paste': { const t = $('#imp-paste').value; if (t.trim()) readImport(t); break; }
    case 'imp-back': UI.imp = {}; refreshSheet(importSheet()); bindDrop(); break;
    case 'imp-go': DB.importStudents(UI.imp.good, meObj().name); toast(UI.imp.good.length + ' students imported'); UI.imp = null; closeSheet(); render(); break;
  }
});

document.addEventListener('submit', function (e) {
  const f = e.target, kind = f.dataset.form; if (!kind) return;
  e.preventDefault();
  const L = UI.login;
  if (kind === 'staff') {
    const acct = DB.staffLogin(f.email.value, f.password.value);
    if (!f.email.value.trim() || !f.password.value) { $('#lg-err').textContent = 'Enter your email and password.'; return; }
    const fits = acct && (L.role === 'mentor' ? !!acct.mentorOf : acct.role === L.role);
    if (!fits) { $('#lg-err').textContent = acct ? (L.role === 'mentor' ? 'This account has no mentor group.' : 'That is a ' + ROLES[acct.role].name + ' account. Pick ' + ROLES[acct.role].name + ' above.') : 'That email and password don\'t match.'; f.password.value = ''; f.password.focus(); return; }
    toast('Signed in as ' + acct.name + (L.role === 'mentor' ? ' (mentor)' : '')); signIn({ role: L.role === 'mentor' ? 'mentor' : acct.role, id: acct.id });
  } else if (kind === 'usn') {
    const v = f.usn.value.trim().toUpperCase(); L.typed = v;
    if (!v) return loginErr('Enter a USN.');
    if (!DB.student(v)) return loginErr('Details don\'t match. Check the USN and try again.');
    L.usn = v; L.err = ''; L.hint = null; L.focus = true; render();
  } else if (kind === 'pin') {
    const who = L.role === 'parent' ? 'parent' : 'student';
    const pin = f.pin.value;
    if (!/^\d{4}$/.test(pin)) return loginErr('Enter your 4-digit PIN.');
    const r = DB.tryPin(L.usn, who, pin);
    if (r.ok) { signIn({ role: L.role, usn: DB.student(L.usn).usn }); return; }
    L.hint = r.hint; L.fails = r.fails || 5;
    loginErr(r.err === 'locked' ? 'Too many wrong tries. Locked for 15 minutes.' : 'Details don\'t match.');
  } else if (kind === 'claim') {
    const who = L.role === 'parent' ? 'parent' : 'student';
    const p1 = f.pin1.value, p2 = f.pin2.value, hint = f.hint.value;
    if (!/^\d{4}$/.test(p1)) return loginErr('Choose a 4-digit PIN.');
    if (p1 !== p2) return loginErr('The two PINs don\'t match.');
    if (/^(\d)\1{3}$/.test(p1) || p1 === '1234' || p1 === '0000') return loginErr('That PIN is too easy to guess. Pick another.');
    try { DB.claim(L.usn, who, p1, hint, deviceName()); }
    catch (err) { return loginErr({ hint: 'Add a hint.', hintpin: 'The hint can\'t contain the PIN.', claimed: 'This account was just set up. Sign in with its PIN.', pin: 'Choose a 4-digit PIN.' }[err.message] || 'Something went wrong.'); }
    toast('PIN set. Welcome to Present!'); signIn({ role: L.role, usn: DB.student(L.usn).usn });
  } else if (kind === 'ann') { postAnnouncement(); }
  else if (kind === 'leave') {
    const err = $('#leave-err');
    if (!f.reason.value.trim()) { err.textContent = 'Write the reason.'; return; }
    if (f.to.value < f.from.value) { err.textContent = 'The end date is before the start date.'; return; }
    if (!f.ack.checked) { err.textContent = 'Please tick the box to confirm you will still hand in the official letter.'; return; }
    DB.addLeave({ from: f.from.value, to: f.to.value, reason: f.reason.value.trim(), teacher: f.teacher.value, photo: UI.photos.leave || null }, ME.usn);
    toast('Sent to ' + DB.staff(f.teacher.value).name); delete UI.photos.leave; closeSheet(); render();
  } else if (kind === 'doubt') {
    const err = $('#doubt-err');
    if (!f.text.value.trim()) { err.textContent = 'Type your question.'; return; }
    try { DB.addDoubt({ subj: f.subj.value, teacher: f.teacher.value, text: f.text.value.trim(), photo: UI.photos.doubt || null }, ME.usn); } catch (x) { err.textContent = x.message; return; }
    toast('Sent to ' + DB.staff(f.teacher.value).name + '. The answer comes to your inbox.'); delete UI.photos.doubt; closeSheet(); render();
  } else if (kind === 'feedback') {
    const r = DB.FB_QS.map(function (_, j) { const x = f.querySelector('input[name=q' + j + ']:checked'); return x ? +x.value : null; });
    if (r.some(function (x) { return x === null; })) { toast('Rate all four questions'); return; }
    try { DB.submitFeedback(ME.usn, f.dataset.tid, r, f.comment.value.trim()); } catch (x) { toast(x.message); return; }
    toast('Thank you. Sent anonymously.'); render();
  }
});

document.addEventListener('input', function (e) {
  const el = e.target, a = el.dataset.act;
  if (el.closest('.pinbox')) { el.value = el.value.replace(/\D/g, '').slice(0, 4); syncPinDots(el); return; }
  if (a === 'tgt') { UI.tgt = +el.value; rerenderKeepFocus('[data-act=tgt]'); }
  else if (a === 'ext') { UI.ext = +el.value; rerenderKeepFocus('[data-act=ext]'); }
  else if (a === 'clk') { DB.setClock(+el.value); $('#clk-v').textContent = hm(+el.value); rerenderBehind(); }
  else if (a === 'subj-search') { UI.subjQ = el.value; rerenderKeepFocus('[data-act=subj-search]'); }
  else if (a === 'rec-search') { UI.recQ = el.value; rerenderKeepFocus('[data-act=rec-search]'); }
  else if (a === 'fee-search') { UI.feeQ = el.value; rerenderKeepFocus('[data-act=fee-search]'); }
  else if (a === 'pd-search') { UI.pdQ = el.value; rerenderKeepFocus('[data-act=pd-search]'); }
  else if (el.id === 'edit-reason' && UI.take) { UI.take.reason = el.value; el.classList.remove('err'); }
});
document.addEventListener('change', function (e) {
  const el = e.target, a = el.dataset.act;
  if (a === 'clk') pushTick();
  else if (a === 'mfield') { UI.mField = el.value; render(); }
  else if (a === 'm-class') { const p = el.value.split('|'); UI.mSubj = p[0]; UI.mSec = p[1]; render(); }
  else if (a === 'mute') { const m = Object.assign({}, DB.muted(userKey())); m[el.dataset.k] = !el.checked; DB.setMute(userKey(), m); toast(el.checked ? 'Notifications on' : 'Muted. Items still arrive in the inbox.'); }
  else if (a === 'setup-tick') { const k = el.dataset.k, L = UI.setupDraft; if (el.checked) { if (L.indexOf(k) < 0) L.push(k); } else L.splice(L.indexOf(k), 1); const s = $('.page-h + .card .row .small'); if (s) s.textContent = L.length + ' class' + (L.length === 1 ? '' : 'es') + ' ticked'; }
  else if (a === 'hod-tick') { const k = el.dataset.k, L = UI.hodDraft.list; if (el.checked) { if (L.indexOf(k) < 0) L.push(k); } else L.splice(L.indexOf(k), 1); }
  else if (a === 'up-subj') { readUpForm(); const s = el.value; UI.up.subj = s; UI.up.sections = DB.teaching(ME.id).filter(function (x) { return x.subj === s; }).map(function (x) { return x.section; }); render(); }
  else if (a === 'up-sec') { readUpForm(); const L = UI.up.sections; if (el.checked) { if (L.indexOf(el.value) < 0) L.push(el.value); } else L.splice(L.indexOf(el.value), 1); render(); }
  else if (el.id === 'up-file' && el.files[0]) { $('#up-fname').innerHTML = ic('file') + ' ' + h(el.files[0].name) + ' · ' + kb(Math.max(1, Math.round(el.files[0].size / 1024))); }
  else if (el.id === 'ann-files' && el.files.length) { $('#ann-fname').innerHTML = ic('clip') + ' ' + Array.prototype.map.call(el.files, function (f) { return h(f.name); }).join(', '); }
  else if (a === 'ann-pick') { readAnnForm(); const k = el.dataset.k, v = k === 'sems' ? +el.value : el.value, L = UI.ann[k]; if (el.checked) { if (L.indexOf(v) < 0) L.push(v); } else L.splice(L.indexOf(v), 1); rerenderKeepFocus('#ann-title'); }
  else if (a === 'ann-opt') { readAnnForm(); UI.ann[el.dataset.k] = el.checked; render(); }
  else if (a === 'tt-cell') { const d = el.dataset.d, p = el.dataset.p; if (!UI.ttDraft[d]) UI.ttDraft[d] = {}; if (el.value) UI.ttDraft[d][p] = el.value; else delete UI.ttDraft[d][p]; }
  else if (a === 'end-batch') { DB.setEndBatch(+el.dataset.d, el.value ? +el.value : null, meObj().name); toast('Saved'); }
  else if (a === 'photo-pick' && el.files[0]) {
    const k = el.dataset.k;
    compressImage(el.files[0], +(el.dataset.max || 1200), 0.7).then(function (url) {
      UI.photos[k] = url;
      if (k.indexOf('qz-') === 0) { readQuizForm(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
      const lab = el.closest('.photo-drop'); if (lab) { lab.innerHTML = '<img src="' + url + '" alt="Selected photo">'; lab.appendChild(el); }
      toast('Photo added (' + Math.round(url.length * 0.75 / 1024) + ' KB after shrinking)');
    }, function (e) { toast(e.message); });
  }
  else if (a === 'qz-sec') { readQuizForm(); const L = UI.qzDraft.sections; if (el.checked) { if (L.indexOf(el.value) < 0) L.push(el.value); } else L.splice(L.indexOf(el.value), 1); render(); }
  else if (a === 'qz-file' && el.files[0]) { const r = new FileReader(); r.onload = function () { readQuizForm(); UI.qzDraft.text = String(r.result); render(); }; r.readAsText(el.files[0]); }
  else if (el.id === 'qz-num') saveNumAnswer();
  else if (a === 'ex-row') { const r = UI.exRows.rows[+el.dataset.i]; r[el.dataset.k] = el.value; }
  else if (a === 'hall-file' && el.files[0]) { const r = new FileReader(); r.onload = function () { $('#hall-paste').value = String(r.result); }; r.readAsText(el.files[0]); }
  else if (a === 'fee-file' && el.files[0]) { const name = el.files[0].name, r = new FileReader(); r.onload = function () { const rows = parseFeeRows(String(r.result)); UI.feePrev = { rows: rows, p: DB.previewFees(rows), file: name }; render(); }; r.readAsText(el.files[0]); }
  else if (a === 'cls-date') { UI.clsDate = el.value; render(); }
  else if (a === 'imp-file' && el.files[0]) { const r = new FileReader(); r.onload = function () { readImport(String(r.result)); }; r.readAsText(el.files[0]); }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { if ($('.credits')) $('.credits').remove(); else if ($('.walk')) closeWalk(); else closeSheet(); }
  if ($('.walk') && UI.walk && walkSteps()[UI.walk.step] === 'tour' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { UI.walk.tour = Math.max(0, Math.min(3, UI.walk.tour + (e.key === 'ArrowRight' ? 1 : -1))); drawWalk(); }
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

/* ---------- live updates across tabs/roles in this browser ---------- */
window.addEventListener('storage', function (e) {
  if (e.key && e.key.indexOf('present.demo') !== 0) return;
  DB.reload();
  if (!$('.sheet') && !$('.walk') && !(document.activeElement && document.activeElement.matches('input,select,textarea'))) rerenderBehind();
  pushTick();
});
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.deferredInstall = e; });

/* ---------- start ---------- */
const th = lsGet(LS_THEME); if (th) document.documentElement.dataset.theme = th;
window.addEventListener('hashchange', function () { render(); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
render();
pushTick();
// keep "now" moving: re-render each minute and deliver anything that has become due
setInterval(function () {
  pushTick();
  if (ME && !$('.sheet') && !$('.walk') && !$('.credits') && !(parseRoute().arg && parseRoute().tab === 'classes') && !(document.activeElement && document.activeElement.matches('input,select,textarea'))) rerenderBehind();
}, 60000);

function saveNumAnswer() {
  const el = $('#qz-num'); if (!el || !ME) return;
  const q = DB.quiz(parseRoute().arg); if (!q) return;
  const v = el.value.trim();
  const a = DB.attemptOf(q, ME.usn); if (!a || a.submitted) return;
  if ((a.answers[el.dataset.q] === undefined ? '' : String(a.answers[el.dataset.q])) === v) return;
  DB.saveAnswer(q, ME.usn, el.dataset.q, v); flashSaved();
}
