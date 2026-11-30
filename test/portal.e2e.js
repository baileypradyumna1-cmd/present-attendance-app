const { chromium } = require('playwright');
// Usage: python3 -m http.server 8765  (in the repo folder), then: node test/portal.e2e.js [screenshot-folder]
const OUT = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const run = async (name, vp, fn) => {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ' PAGEERR ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' CONSOLE ' + m.text()); });
    await p.goto('http://localhost:8765/index.html');
    await p.waitForTimeout(400);
    await fn(p);
    await ctx.close();
  };
  const login = async (p, role, idx = 0) => {
    await p.click(`.role[data-role=${role}]`);
    if (await p.locator('.login-form').count()) { await p.locator('[data-act=fill-login]').nth(idx).click(); await p.click('.login-form button[type=submit]'); }
    else await p.locator('.acct').nth(idx).click();
    await p.waitForTimeout(700);
  };
  await run('landing', { width: 1280, height: 900 }, async p => { await p.screenshot({ path: OUT + '/01-landing.png', fullPage: true }); });
  await run('student', { width: 1280, height: 900 }, async p => {
    await login(p, 'student', 7);
    await p.evaluate(() => { document.querySelector('[data-act=clock]').click(); });
    await p.locator('[data-act=clk]').fill('640'); await p.click('.sheet [data-act=close]'); await p.waitForTimeout(1500);
    await p.screenshot({ path: OUT + '/02-student-home.png', fullPage: true });
    await p.click('a[href="#/student/calendar"]'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/03-student-cal.png', fullPage: true });
    await p.click('a[href="#/student/marks"]'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/04-student-marks.png', fullPage: true });
    await p.click('a[href="#/student/targets"]'); await p.waitForTimeout(300); await p.locator('[data-act=tgt]').fill('9'); await p.screenshot({ path: OUT + '/05-student-targets.png', fullPage: true });
  });
  await run('teacher', { width: 1280, height: 900 }, async p => {
    await login(p, 'teacher', 0);
    await p.screenshot({ path: OUT + '/06-teacher.png', fullPage: true });
    await p.locator('.sess').first().click(); await p.waitForTimeout(300);
    console.log('pub disabled before', await p.locator('#pub').isDisabled());
    await p.click('[data-act=all-present]'); await p.waitForTimeout(600);
    await p.locator('.seat').nth(3).click(); await p.locator('.seat').nth(10).click();
    await p.screenshot({ path: OUT + '/07-teacher-take.png', fullPage: true });
    console.log('counts', await p.locator('#counts').innerText());
    await p.click('#pub'); await p.waitForTimeout(300);
    console.log('after publish', await p.locator('.sess').first().innerText());
    await p.click('a[href="#/teacher/marks"]'); await p.waitForTimeout(300);
    await p.locator('#marks-tbl input').first().fill('22'); await p.click('[data-act=save-marks]');
    await p.screenshot({ path: OUT + '/08-teacher-marks.png' });
  });
  await run('mentor', { width: 1280, height: 900 }, async p => {
    await login(p, 'mentor', 0); await p.screenshot({ path: OUT + '/09-mentor.png', fullPage: true });
    await p.locator('.mentee').first().click(); await p.waitForTimeout(400); await p.fill('#note-txt', 'Called parents'); await p.click('[data-act=add-note]'); await p.screenshot({ path: OUT + '/10-mentor-sheet.png' });
  });
  await run('hod', { width: 1280, height: 900 }, async p => {
    await login(p, 'hod'); await p.screenshot({ path: OUT + '/11-hod.png', fullPage: true });
    await p.locator('.heat .cell').nth(3).click(); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/12-hod-sheet.png' });
    await p.keyboard.press('Escape');
    await p.click('a[href="#/hod/students"]'); await p.click('[data-act=import]');
    await p.fill('#imp-paste', 'USN,Student Name,Section,Batch,Aadhaar No,Father Name,Email\n4pr26ai901,Test One,D,K1,1234,X,a@b.c\n4PR26AI902,Test Two,D,K2,5678,Y,d@e.f\n,Missing,D,K1,,,\n');
    await p.click('[data-act=imp-paste]'); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/13-hod-import.png' });
    await p.click('[data-act=imp-go]'); await p.waitForTimeout(300);
    await p.fill('[data-act=search]', 'test'); await p.waitForTimeout(300); console.log('search rows', await p.locator('tbody tr').count());
    await p.click('a[href="#/hod/timetable"]'); await p.click('[data-act=tt-start]');
    await p.locator('[data-act=tt-cell]').first().selectOption('s:eng'); await p.click('[data-act=tt-preview]'); await p.waitForTimeout(200);
    await p.screenshot({ path: OUT + '/14-hod-tt.png', fullPage: true });
    await p.click('[data-act=tt-submit]'); await p.waitForTimeout(200);
    await p.click('[data-act=signout]'); await login(p, 'principal');
    await p.screenshot({ path: OUT + '/15-principal.png', fullPage: true });
    await p.click('a[href="#/principal/approvals"]'); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/16-approvals.png', fullPage: true });
    await p.click('[data-act=tt-decide][data-ok="1"]'); await p.waitForTimeout(200);
    await p.click('[data-act=credits]'); await p.waitForTimeout(9000); await p.screenshot({ path: OUT + '/17-credits.png' });
  });
  await run('mobile', { width: 390, height: 844 }, async p => {
    await p.screenshot({ path: OUT + '/20-m-landing.png' });
    await login(p, 'student', 1); await p.waitForTimeout(1200);
    await p.screenshot({ path: OUT + '/21-m-student.png', fullPage: true });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth); console.log('mobile scrollWidth', sw);
    await p.click('[data-act=signout]'); await login(p, 'teacher', 0);
    await p.locator('.sess').first().click(); await p.click('[data-act=all-present]'); await p.waitForTimeout(700);
    await p.locator('.seat').nth(5).click();
    await p.screenshot({ path: OUT + '/22-m-take.png', fullPage: true });
    console.log('mobile take scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
    await p.click('[data-act=signout]'); await login(p, 'hod'); await p.screenshot({ path: OUT + '/23-m-hod.png', fullPage: true });
    console.log('mobile hod scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  });
  await run('dark', { width: 1280, height: 900 }, async p => {
    await p.emulateMedia({ colorScheme: 'dark' }); await login(p, 'student', 7); await p.waitForTimeout(1300);
    await p.screenshot({ path: OUT + '/30-dark-student.png', fullPage: true });
    await p.click('[data-act=signout]'); await login(p, 'hod'); await p.screenshot({ path: OUT + '/31-dark-hod.png' });
  });
  await run('login', { width: 1280, height: 900 }, async p => {
    await p.click('.role[data-role=hod]');
    await p.fill('#lg-email', 'hod@present.demo'); await p.fill('#lg-pass', 'wrong'); await p.click('.login-form button[type=submit]');
    console.log('wrong pw ->', await p.locator('#lg-err').innerText(), '| still on landing:', await p.locator('.login-form').count() === 1);
    await p.click('[data-act=pw-toggle]'); console.log('pw type after toggle', await p.locator('#lg-pass').getAttribute('type'));
    await p.fill('#lg-email', ' HOD@present.demo '); await p.fill('#lg-pass', 'Hod@123'); await p.press('#lg-pass', 'Enter'); await p.waitForTimeout(500);
    console.log('right pw ->', await p.evaluate(() => location.hash));
    await p.click('[data-act=signout]'); await p.click('.role[data-role=teacher]'); await p.fill('#lg-email', 'chem.teacher@present.demo'); await p.fill('#lg-pass', 'Teacher@123'); await p.click('.login-form button[type=submit]'); await p.waitForTimeout(400); console.log('teacher login ->', await p.evaluate(() => location.hash), await p.locator('.who-t b').innerText()); await p.click('[data-act=signout]'); await p.click('.role[data-role=teacher]'); await p.screenshot({ path: OUT + '/40-login-teacher.png', fullPage: true });
  });
  await run('login-m', { width: 390, height: 844 }, async p => { await p.click('.role[data-role=principal]'); await p.locator('.picker').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/41-login-mobile.png', fullPage: true }); console.log('login mobile scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth)); });
  for (const [n, vp] of [['tracker', { width: 1280, height: 900 }], ['tracker-m', { width: 390, height: 844 }]]) await run(n, vp, async p => {
    await p.goto('http://localhost:8765/tracker.html'); await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + '/50-' + n + '.png' });
    console.log(n, 'scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
    await p.click('[data-tab=marks]'); await p.click('.back-portal'); await p.waitForTimeout(400);
    console.log(n, 'back link ->', p.url(), await p.locator('h1').first().innerText());
  });
  await run('credits', { width: 1280, height: 900 }, async p => { await p.click('[data-act=credits]'); await p.waitForTimeout(9000); await p.screenshot({ path: OUT + '/60-credits.png' }); console.log('credits name', await p.locator('.credits .nm.star').innerText()); });
  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
