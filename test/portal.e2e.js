// Browser test for the Present demo (index.html).
// Usage: in the repo folder run  python3 -m http.server 8765  then  node test/portal.e2e.js [screenshot-folder]
const { chromium } = require('playwright');
const OUT = process.argv[2] || require('os').tmpdir();
const BASE = process.env.PRESENT_URL || 'http://localhost:8765/index.html';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctxFor = async (vp, extra) => {
    const ctx = await b.newContext(Object.assign({ viewport: vp, deviceScaleFactor: 1 }, extra || {}));
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    p.on('dialog', d => d.accept());
    await p.goto(BASE); await p.waitForTimeout(400);
    return { ctx, p };
  };
  const shot = (p, n, full) => p.screenshot({ path: OUT + '/' + n + '.png', fullPage: !!full });
  const clock = (p, m) => p.evaluate(m => { DB.setClock(m); window.dispatchEvent(new HashChangeEvent('hashchange')); }, m);
  const skipWalk = async p => { if (await p.locator('.walk').count()) await p.click('[data-act=walk-skip]'); };
  const signOut = async p => { await p.evaluate(() => document.querySelector('[data-act=menu]').click()); await p.click('.sheet [data-act=signout]'); await p.waitForTimeout(200); };
  const staffIn = async (p, role, email) => {
    await p.click(`.role[data-role=${role}], [data-act=pick][data-role=${role}]`);
    await p.fill('#lg-email', email); await p.fill('#lg-pass', { teacher: 'Teacher@123', hod: 'Hod@123', principal: 'Principal@123', admin: 'Admin@123' }[role]);
    await p.click('.login-form button[type=submit]'); await p.waitForTimeout(500); await skipWalk(p);
  };
  const learnerIn = async (p, role, usn, pin) => {
    await p.click(`.role[data-role=${role}]`);
    await p.fill('#lg-usn', usn); await p.click('.login-form button[type=submit]');
    await p.fill('input[name=pin]', pin); await p.click('.login-form button[type=submit]'); await p.waitForTimeout(500);
  };

  /* ---------------- desktop: one browser, every role, changes flow between them ---------------- */
  const { p } = await ctxFor({ width: 1280, height: 900 });
  await shot(p, '01-landing', true);
  const usns = await p.evaluate(() => { const A = DB.sectionStudents('CSE-5A'); return { pre: A[1].usn, fresh: A[14].usn, any: A[3].usn }; });

  // student: wrong PIN shows the hint; then the demo PIN works and the walkthrough opens
  await p.click('.role[data-role=student]');
  await p.fill('#lg-usn', usns.pre.toLowerCase()); await p.click('.login-form button[type=submit]');
  ok(await p.locator('.usn-chip').count() === 1, 'USN step shows the student');
  await p.fill('input[name=pin]', '9999'); await p.click('.login-form button[type=submit]');
  ok(/Hint/.test(await p.locator('.login-form').innerText()), 'hint appears only after a wrong PIN');
  await p.fill('input[name=pin]', '1234'); await p.click('.login-form button[type=submit]'); await p.waitForTimeout(500);
  ok(await p.locator('.walk').count() === 1, 'first sign-in opens the walkthrough');
  await shot(p, '02-walk-phone');
  await p.click('[data-act=walk-phone][data-v=ios]'); await p.click('[data-act=walk-next]'); await shot(p, '03-walk-home');
  await p.click('[data-act=walk-next]'); await shot(p, '04-walk-notify');
  await p.click('[data-act=walk-next]'); await p.click('[data-act=walk-next]');
  for (let i = 0; i < 3; i++) await p.click('[data-act=walk-next]');
  await shot(p, '05-walk-tour');
  await p.click('[data-act=walk-next]');
  ok(await p.locator('.walk').count() === 0, 'walkthrough finishes');
  await clock(p, 11 * 60 + 40); await p.waitForTimeout(1300);
  await shot(p, '06-student-home', true);
  ok(await p.locator('.rw').count() === 6, 'bunk runway shows 6 subjects');
  ok(await p.locator('.bell .badge').count() === 1, 'bell shows an unread count');
  await p.click('a[href="#/student/subjects"]'); await p.waitForTimeout(200); await shot(p, '07-subjects', true);
  await p.locator('.subj-card').first().click(); await p.waitForTimeout(300); await shot(p, '08-subject-page', true);
  await p.locator('[data-act=file-open]').first().click(); await p.waitForTimeout(500);
  ok(await p.locator('.sheet iframe.pdf').count() === 1, 'opening a file shows the PDF preview');
  await shot(p, '09-file-preview'); await p.keyboard.press('Escape');
  await p.locator('[data-act=file-offline]').first().click(); await p.waitForTimeout(300);
  ok(await p.locator('.btn.saved').count() >= 1, 'save offline marks the file');
  await p.click('a[href="#/student/subjects"]'); await p.fill('[data-act=subj-search]', 'question bank'); await p.waitForTimeout(300);
  ok((await p.locator('.file').count()) > 3, 'library search finds question banks');
  await p.click('a[href="#/student/inbox"]'); await p.waitForTimeout(200); await shot(p, '10-inbox', true);
  const ibCount = await p.locator('.ib-item').count(); ok(ibCount > 10, 'inbox has 2 weeks of history (' + ibCount + ')');
  ok(/Delivered/.test(await p.locator('.ib-item').first().innerText()), 'inbox items show delivery time');
  await p.click('[data-act=ib-filter][data-v=attendance]'); await p.waitForTimeout(150);
  const attTitles = await p.locator('.ib-t').allInnerTexts();
  ok(attTitles.every(t => /Absent|Correction|below|missed/.test(t)), 'attendance filter only shows attendance');
  const absItem = p.locator('.ib-item').filter({ hasText: 'Absent' }).first();
  if (await absItem.count()) { await absItem.click(); await p.waitForTimeout(300); ok(/attendance/.test(await p.evaluate(() => location.hash)), 'tapping an absence opens attendance'); }
  await p.click('a[href="#/student/attendance"]'); await shot(p, '11-attendance', true);
  await p.click('a[href="#/student/marks"]'); await shot(p, '12-marks', true);
  await p.click('a[href="#/student/targets"]'); await p.click('[data-act=tgt-mode][data-v=cgpa]'); await p.locator('[data-act=tgt]').fill('8.5'); await p.waitForTimeout(150); await shot(p, '13-targets', true);
  await p.click('a[href="#/student/news"]'); await shot(p, '14-news', true);
  await p.click('a[href="#/student/calendar"]'); await shot(p, '15-calendar', true);
  await p.evaluate(() => document.querySelector('[data-act=menu]').click()); await p.click('.sheet [data-act=account]'); await shot(p, '16-account'); await p.keyboard.press('Escape');
  await signOut(p);

  // student: brand-new account flow, hint containing the PIN is refused
  await p.click('.role[data-role=student]'); await p.fill('#lg-usn', usns.fresh); await p.click('.login-form button[type=submit]');
  ok(await p.locator('form[data-form=claim]').count() === 1, 'unclaimed USN asks to set a PIN');
  await p.fill('input[name=pin1]', '4826'); await p.fill('input[name=pin2]', '4826'); await p.fill('input[name=hint]', 'it is 4826');
  await p.click('.login-form button[type=submit]');
  ok(/can't contain/.test(await p.locator('.lg-err').innerText()), 'hint with the PIN is refused');
  await p.fill('input[name=pin1]', '4826'); await p.fill('input[name=pin2]', '4826'); await p.fill('input[name=hint]', 'grandma house no.');
  await p.click('.login-form button[type=submit]'); await p.waitForTimeout(400); await skipWalk(p);
  ok(/student/.test(await p.evaluate(() => location.hash)), 'new student signs in after setting a PIN');
  await signOut(p);

  // parent of the first student
  await learnerIn(p, 'parent', usns.pre, '1234'); await skipWalk(p); await p.waitForTimeout(800);
  ok(/Viewing as parent/.test(await p.locator('.parent-bar').innerText()), 'parent sees the student name at the top');
  await shot(p, '17-parent-home', true);
  await signOut(p);

  // lockout after 5 wrong tries
  await p.click('.role[data-role=student]'); await p.fill('#lg-usn', usns.any); await p.click('.login-form button[type=submit]');
  for (let i = 0; i < 5; i++) { await p.fill('input[name=pin]', '0' + (100 + i)); await p.click('.login-form button[type=submit]'); }
  ok(/Locked/.test(await p.locator('.login-form').innerText()), '5 wrong PINs lock the account');
  await p.click('[data-act=lg-back]');

  // teacher: first login picks subjects, then takes attendance in the current period
  const sess = await p.evaluate(() => { const d = DB.today(); for (const m of [520, 570, 640, 690, 800, 850, 905]) { DB.setClock(m); const s = DB.sessionsFor('T003', d).filter(x => !x.taken && m >= x.period.start && m < x.period.end)[0]; if (s) return { key: s.key, start: s.period.start, sec: s.section, subj: s.subj }; } return null; });
  ok(!!sess, 'found a class for the teacher to take now: ' + JSON.stringify(sess));
  await staffIn(p, 'teacher', 'neha.kulkarni@dit.demo');
  ok(/setup/.test(await p.evaluate(() => location.hash)), 'teacher first login opens subject setup');
  await shot(p, '20-teacher-setup', true);
  await p.click('[data-act=setup-save]'); await p.waitForTimeout(300);
  await clock(p, sess.start + 5); await p.waitForTimeout(200);
  await shot(p, '21-teacher-classes', true);
  await p.click(`[data-act=open-sess][data-key="${sess.key}"]`); await p.waitForTimeout(300);
  ok(await p.locator('#pub').isDisabled(), 'publish waits until everyone is marked');
  await p.click('[data-act=all-present]'); await p.waitForTimeout(500);
  const victim = await p.locator('.seat').nth(1).getAttribute('data-usn');
  await p.locator('.seat').nth(1).click(); await p.locator('.seat').nth(7).click();
  await shot(p, '22-take', true);
  await p.click('#pub'); await p.waitForTimeout(300);
  ok(/absence notifications go out at/.test(await p.locator('#toast').innerText()), 'publishing tells when absences go out');
  // upload notes to both sections
  await p.click('a[href="#/teacher/library"]'); await p.waitForTimeout(200);
  await p.click('[data-act=up-mod][data-v="5"]'); await p.fill('#up-note', 'Revised for Test 3');
  await shot(p, '23-upload', true);
  await p.click('[data-act=up-go]'); await p.waitForTimeout(400);
  // announce to own class
  await p.click('a[href="#/teacher/announce"]'); await p.waitForTimeout(200);
  await p.fill('#ann-title', 'Lab records due Thursday'); await p.fill('#ann-body', 'Bring your signed lab records.');
  await p.click('[data-act=ann-opt][data-k=urgent]'); await p.fill('#ann-title', 'Lab records due Thursday'); await p.fill('#ann-body', 'Bring your signed lab records.');
  await p.click('[data-act=ann-post]'); await p.waitForTimeout(300);
  ok(/Posted/.test(await p.locator('#toast').innerText()), 'teacher announcement posts');
  await shot(p, '24-announce', true);
  await p.click('a[href="#/teacher/myclass"]'); await shot(p, '25-myclass', true);
  await signOut(p);

  // the absent student: sees the absence on the attendance page at once, notification at the batch
  const vName = await p.evaluate(u => DB.student(u).usn, victim);
  await learnerIn(p, 'student', vName, await p.evaluate(u => DB.account(u, 'student') ? '1234' : '1234', vName)); await skipWalk(p);
  const before = await p.evaluate(() => DB.inboxFor(DB.student(JSON.parse(localStorage.getItem('present.demo.session')).usn)).filter(i => /Absent today/.test(i.title) && i.delivered.startsWith(DB.today())).length);
  const batch = await p.evaluate(() => DB.deliveryFor(DB.now()).at);
  await clock(p, await p.evaluate(b => DB.stMin(b) + 1, batch)); await p.waitForTimeout(300);
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  const after = await p.evaluate(() => DB.inboxFor(DB.student(JSON.parse(localStorage.getItem('present.demo.session')).usn)).filter(i => /Absent today/.test(i.title) && i.delivered.startsWith(DB.today())).length);
  ok(after > before, 'absence reaches the inbox at the batch time (' + batch + ')');
  await p.click('a[href="#/student/inbox"]'); await p.waitForTimeout(200);
  const txt = await p.locator('main').innerText();
  ok(/Lab records due Thursday/.test(txt), 'teacher announcement is in the student inbox at once');
  ok(/Module 5 notes/.test(txt), 'new upload is in the student inbox');
  await shot(p, '26-inbox-after', true);
  await signOut(p);

  // Mentor: insights, notes, flags to the class teacher and HOD
  await p.click('.role[data-role=mentor]');
  ok(await p.locator('.demo-creds .acct').count() === 8, 'mentor sign-in lists the 8 teacher-mentors');
  await p.fill('#lg-email', 'kavya.shetty@dit.demo'); await p.fill('#lg-pass', 'Teacher@123'); await p.click('.login-form button[type=submit]'); await p.waitForTimeout(500);
  ok(await p.locator('.walk').count() === 1, 'mentor first sign-in opens the guide');
  await skipWalk(p);
  ok(/mentor\/mentees|#\/mentor$/.test(await p.evaluate(() => location.hash)), 'mentor lands on mentees');
  await shot(p, '27-mentor-list', true);
  const flaggedRow = p.locator('.mentee').filter({ hasText: 'Flagged' }).first();
  ok(await flaggedRow.count() === 1, 'seeded flag shows on the mentee list');
  await p.click('[data-act=mfilter][data-v=all]'); await p.waitForTimeout(150);
  ok(await p.locator('.mentee').count() === 30, 'mentor sees 30 mentees');
  await p.click('[data-act=mfilter][data-v=risk]'); await p.waitForTimeout(150);
  const target = p.locator('.mentee').filter({ hasNotText: 'Flagged' }).first();
  const tname = (await target.locator('b').first().innerText()).trim();
  await target.click(); await p.waitForTimeout(300);
  ok(await p.locator('.insights li').count() > 0, 'student page shows insights');
  ok(/Internal performance/.test(await p.locator('main').innerText()), 'student page shows internal marks');
  await p.fill('#mnote-txt', 'Met after class; agreed to attend the Saturday lab.'); await p.click('[data-act=mnote-add]'); await p.waitForTimeout(200);
  ok(/agreed to attend the Saturday lab/.test(await p.locator('main').innerText()), 'mentor note saved');
  await p.fill('#flag-txt', 'Missing first-period classes again. Please speak to the parents.'); await p.check('input[name=flag-level][value=urgent]', { force: true });
  await p.click('[data-act=flag-send]'); await p.waitForTimeout(300);
  ok(/Flag sent to/.test(await p.locator('#toast').innerText()), 'flag sent to class teacher and HOD');
  await shot(p, '28-mentor-student', true);
  const flagUsn = await p.evaluate(() => DB.flagsAll()[0].usn);
  const ctEmail = await p.evaluate(u => DB.classTeacherOf(DB.student(u).section).email, flagUsn);
  const hodEmail = await p.evaluate(u => DB.hodOf(DB.student(u).dept).email, flagUsn);
  await p.click('a[href="#/mentor/flags"]'); await p.waitForTimeout(200);
  ok(await p.locator('.flag').count() >= 2, 'mentor flags page lists own flags');
  await signOut(p);
  // class teacher acknowledges
  await staffIn(p, 'teacher', ctEmail); if (/setup/.test(await p.evaluate(() => location.hash))) { await p.click('[data-act=setup-save]'); await p.waitForTimeout(200); }
  ok(await p.locator('.tab-badge').count() >= 1, 'class teacher sees a flag badge');
  await p.click('.tabs.desk a[href="#/teacher/myclass"]'); await p.waitForTimeout(300);
  ok(/Flags from mentors/.test(await p.locator('main').innerText()) && (await p.locator('main').innerText()).includes(tname), 'class teacher sees the new flag in My class');
  const fid = await p.evaluate(() => DB.flagsAll()[0].id);
  await p.fill('#fr-' + fid, 'Called the parents; they will make sure of the bus.'); await p.click(`[data-act=flag-upd][data-id="${fid}"][data-status=ack]`); await p.waitForTimeout(300);
  await shot(p, '29-classteacher-flags', true);
  ok(await p.evaluate(() => DB.flagsAll()[0].status) === 'ack', 'class teacher acknowledged the flag');
  await signOut(p);
  // HOD resolves
  await staffIn(p, 'hod', hodEmail);
  await p.click('.tabs.desk a[href="#/hod/flags"]'); await p.waitForTimeout(300);
  ok((await p.locator('main').innerText()).includes(tname), 'HOD sees the flag');
  await p.click(`[data-act=flag-upd][data-id="${fid}"][data-status=resolved]`); await p.waitForTimeout(300);
  ok(await p.evaluate(() => DB.flagsAll()[0].status) === 'resolved', 'HOD resolved the flag');
  await shot(p, '29b-hod-flags', true);
  await signOut(p);
  // teacher can switch to the mentor view from the menu
  await staffIn(p, 'teacher', 'kavya.shetty@dit.demo'); if (/setup/.test(await p.evaluate(() => location.hash))) { await p.click('[data-act=setup-save]'); await p.waitForTimeout(200); }
  await p.evaluate(() => document.querySelector('[data-act=menu]').click()); await p.click('.sheet [data-act=switch-role]'); await p.waitForTimeout(300);
  ok(/#\/mentor/.test(await p.evaluate(() => location.hash)), 'teacher switches to mentor view');
  await p.click('.tabs.desk a[href="#/mentor/flags"]'); await p.waitForTimeout(200);
  ok(/Resolved/.test(await p.locator('main').innerText()), 'mentor sees the flag resolved');
  await signOut(p);

  // HOD
  await staffIn(p, 'hod', 'hod.cse@dit.demo');
  await shot(p, '30-hod', true);
  await p.locator('.heat .cell').nth(2).click(); await p.waitForTimeout(300); await shot(p, '31-hod-sheet'); await p.keyboard.press('Escape');
  await p.click('a[href="#/hod/teachers"]'); await shot(p, '32-hod-teachers', true);
  await p.locator('[data-act=hod-edit]').nth(1).click(); await p.locator('[data-act=hod-tick]').first().click(); await p.click('[data-act=hod-save]'); await p.waitForTimeout(200);
  await p.click('a[href="#/hod/timetable"]'); await p.click('[data-act=tt-start]'); await p.locator('[data-act=tt-cell]').first().selectOption({ index: 2 }); await p.click('[data-act=tt-preview]'); await p.click('[data-act=tt-submit]'); await p.waitForTimeout(200);
  await p.click('a[href="#/hod/announce"]'); await shot(p, '33-hod-announce', true);
  ok((await p.locator('[data-act=ann-mode]').allInnerTexts()).join('|') === 'Whole department|A semester|Sections', 'HOD can reach department, semester or sections');
  ok(!(await p.locator('main').innerText()).includes('ECE 3A'), 'HOD cannot pick another department\'s sections');
  await signOut(p);

  // Principal
  await staffIn(p, 'principal', 'principal@dit.demo');
  await shot(p, '40-principal', true);
  await p.click('a[href="#/principal/approvals"]'); await p.click('[data-act=tt-decide][data-ok="1"]'); await p.waitForTimeout(200);
  await p.click('a[href="#/principal/announce"]'); await p.waitForTimeout(200);
  ok((await p.locator('[data-act=ann-mode]').allInnerTexts()).length === 4, 'Principal has whole college, branches, semester and sections');
  await p.fill('#ann-title', 'Rain holiday tomorrow'); await p.fill('#ann-body', 'The college is closed tomorrow due to heavy rain.'); await p.click('[data-act=ann-post]'); await p.waitForTimeout(200);
  await shot(p, '41-principal-announce', true);
  await signOut(p);

  // Admin
  await p.click('[data-act=pick][data-role=admin]'); await p.fill('#lg-email', 'admin@dit.demo'); await p.fill('#lg-pass', 'Admin@123'); await p.click('.login-form button[type=submit]'); await p.waitForTimeout(400); await skipWalk(p);
  await p.fill('[data-act=rec-search]', usns.any); await p.waitForTimeout(200);
  ok(/Locked/.test(await p.locator('tbody').innerText()), 'admin sees the locked account');
  await p.click('[data-act=pin-reset][data-who=student]'); await p.waitForTimeout(200);
  await shot(p, '50-admin-records', true);
  await p.click('[data-act=import]'); await p.fill('#imp-paste', 'USN,Student Name,Branch,Sem,Section,Aadhaar No,Father Name\n4DT24CS901,Test One,CSE,5,A,1234,X\n4DT24EC902,Test Two,ECE,5,B,5678,Y\nbad,,,,,,\n');
  await p.click('[data-act=imp-paste]'); await p.waitForTimeout(200); await shot(p, '51-import');
  ok(/Left out for privacy/.test(await p.locator('.sheet').innerText()), 'import drops sensitive columns');
  await p.click('[data-act=imp-go]'); await p.waitForTimeout(200);
  await p.click('a[href="#/admin/breaks"]'); await p.locator('[data-act=end-batch][data-d="4"]').selectOption('960'); await shot(p, '52-breaks', true);
  await p.click('a[href="#/admin/acal"]'); await p.fill('#cal-l', 'Heavy rain holiday'); await p.click('[data-act=cal-save]'); await p.waitForTimeout(200); await shot(p, '53-acal', true);
  await signOut(p);
  // the reset student now has to set a new PIN
  await p.click('.role[data-role=student]'); await p.fill('#lg-usn', usns.any); await p.click('.login-form button[type=submit]');
  ok(await p.locator('form[data-form=claim]').count() === 1, 'after an admin reset the student sets a new PIN');
  await p.click('[data-act=credits]'); await p.waitForTimeout(8000); await shot(p, '60-credits');
  ok((await p.locator('.credits .nm.star').innerText()) === 'Pradyumna Bailey', 'credits show Pradyumna Bailey');

  /* ---------------- phone sizes ---------------- */
  for (const [n, dev] of [['iphone', { viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1', isMobile: true, hasTouch: true }], ['android', { viewport: { width: 360, height: 780 }, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36', isMobile: true, hasTouch: true }]]) {
    const { p: m } = await ctxFor(dev.viewport, { userAgent: dev.userAgent, isMobile: dev.isMobile, hasTouch: dev.hasTouch });
    await shot(m, '70-' + n + '-landing', true);
    const u = await m.evaluate(() => DB.sectionStudents('ECE-3A')[1].usn);
    await learnerIn(m, 'student', u, '1234');
    ok(await m.locator('.walk').count() === 1, n + ': walkthrough opens');
    ok(await m.locator('.phone-pick button.on').innerText().then(t => t.includes(n === 'iphone' ? 'iPhone' : 'Android')), n + ': guide guesses the phone');
    await m.click('[data-act=walk-next]'); await shot(m, '71-' + n + '-walk-home');
    await m.click('[data-act=walk-skip]');
    await clock(m, 11 * 60 + 40); await m.waitForTimeout(1300);
    if (n === 'iphone') ok(await m.locator('.ios-strip').count() === 1, 'iPhone in a Safari tab sees the Home Screen banner');
    await shot(m, '72-' + n + '-home', true);
    for (const t of ['subjects', 'inbox', 'attendance', 'targets']) {
      await m.goto(BASE + '#/student/' + t); await m.waitForTimeout(300);
      const sw = await m.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= dev.viewport.width, n + ' ' + t + ': no sideways scroll (' + sw + ')');
      await shot(m, '73-' + n + '-' + t, true);
    }
    await m.click('.mob-nav [data-act=more]').catch(() => {}); await m.waitForTimeout(200); await shot(m, '74-' + n + '-more');
    await m.keyboard.press('Escape');
    await signOut(m);
    await staffIn(m, 'teacher', 'kavya.shetty@dit.demo'); await m.click('[data-act=setup-save]'); await m.waitForTimeout(200);
    const k = await m.evaluate(() => { for (const mm of [520, 570, 640, 690, 800, 850, 905]) { DB.setClock(mm); const s = DB.sessionsFor('T001', DB.today()).filter(x => !x.taken && mm >= x.period.start && mm < x.period.end)[0]; if (s) return s.key; } return null; });
    if (k) { await m.goto(BASE + '#/teacher/classes/' + encodeURIComponent(k)); await m.waitForTimeout(300); await m.click('[data-act=all-present]'); await m.waitForTimeout(500); await m.locator('.seat').nth(4).click(); await shot(m, '75-' + n + '-take', true); ok(await m.evaluate(() => document.documentElement.scrollWidth) <= dev.viewport.width, n + ' take: no sideways scroll'); }
    await signOut(m);
    await m.click('.role[data-role=mentor]'); await m.fill('#lg-email', 'deepa.menon@dit.demo'); await m.fill('#lg-pass', 'Teacher@123'); await m.click('.login-form button[type=submit]'); await m.waitForTimeout(400); await skipWalk(m);
    await shot(m, '76-' + n + '-mentor', true);
    ok(await m.evaluate(() => document.documentElement.scrollWidth) <= dev.viewport.width, n + ' mentor list: no sideways scroll');
    await m.locator('.mentee').first().click(); await m.waitForTimeout(300); await shot(m, '77-' + n + '-mentor-student', true);
    ok(await m.evaluate(() => document.documentElement.scrollWidth) <= dev.viewport.width, n + ' mentor student: no sideways scroll');
    await m.context().close();
  }

  /* ---------------- dark mode ---------------- */
  const { p: d } = await ctxFor({ width: 1280, height: 900 }, { colorScheme: 'dark' });
  await learnerIn(d, 'student', await d.evaluate(() => DB.sectionStudents('CSE-3B')[1].usn), '1234'); await skipWalk(d);
  await clock(d, 11 * 60 + 40); await d.waitForTimeout(1300); await shot(d, '80-dark-home', true);
  await d.goto(BASE + '#/student/inbox'); await d.waitForTimeout(300); await shot(d, '81-dark-inbox', true);
  await signOut(d); await staffIn(d, 'hod', 'hod.ece@dit.demo'); await shot(d, '82-dark-hod', true);

  /* ---------------- personal tracker link ---------------- */
  await d.goto(BASE.replace('index.html', 'tracker.html')); await d.click('.back-portal'); await d.waitForTimeout(300);
  ok(/index\.html/.test(d.url()), 'tracker links back to the portal');

  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await b.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
