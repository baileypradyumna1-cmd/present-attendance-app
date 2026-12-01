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
      DB.saveSession(s, absent, meObj().name); UI.take = null;
      const dl = DB.deliveryFor(DB.now()).at;
      toast((was ? 'Correction published. ' : 'Published · ' + absent.length + ' absent. ') + 'Students see it now; absence notifications go out at ' + stTime(dl) + '.');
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
});

document.addEventListener('input', function (e) {
  const el = e.target, a = el.dataset.act;
  if (el.closest('.pinbox')) { el.value = el.value.replace(/\D/g, '').slice(0, 4); syncPinDots(el); return; }
  if (a === 'tgt') { UI.tgt = +el.value; rerenderKeepFocus('[data-act=tgt]'); }
  else if (a === 'ext') { UI.ext = +el.value; rerenderKeepFocus('[data-act=ext]'); }
  else if (a === 'clk') { DB.setClock(+el.value); $('#clk-v').textContent = hm(+el.value); rerenderBehind(); }
  else if (a === 'subj-search') { UI.subjQ = el.value; rerenderKeepFocus('[data-act=subj-search]'); }
  else if (a === 'rec-search') { UI.recQ = el.value; rerenderKeepFocus('[data-act=rec-search]'); }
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
