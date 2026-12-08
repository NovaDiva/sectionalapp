// v37 "Play two tracks together" (Help switch): second track follows the first.
const { chromium } = require('playwright');
const FX = process.argv[2], OUT = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 1024, height: 1366 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => {
    window.__say = 'from the top';
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => {
      const res = [Object.assign([{ transcript: window.__say }], { isFinal: true })];
      this.onresult?.({ resultIndex: 0, results: res }); this.onend?.(); }, 200); } stop() {} abort() {} };
  });
  const dbg = () => page.evaluate(async () => (await import('/js/player.js')).debugState());
  await page.goto('http://localhost:8765/');
  await page.evaluate(() => localStorage.setItem('myParts', '["Alto 1","Alto 2"]'));
  await page.goto('http://localhost:8765/#/songs');
  await page.fill('input[placeholder^="New song"]', 'Let the River Run');
  await page.click('text=+ Add');
  await page.waitForSelector('text=📄 Scores');
  await page.setInputFiles('input[accept^="audio"]', [FX + '/River_Full.mp3', FX + '/River_Alto1.mp3', FX + '/River_Alto2.mp3']);
  await page.waitForTimeout(800);
  await page.click('.tabbar >> text=Rehearsal');
  await page.click('text=Start a new rehearsal');
  await page.click('label:has-text("Let the River Run")');
  await page.click('.track-btn:has-text("Alto 1")');
  await page.click('text=Start rehearsal');
  await page.waitForSelector('.play-panel .track-btn'); await page.waitForTimeout(500);
  console.log('setting off -> together row shown:', await page.isVisible('.with-row'));
  // switch on in Help
  await page.click('.tabbar >> text=Help');
  await page.click('label:has-text("Let me play a second track")');
  await page.click('.tabbar >> text=Rehearsal');
  await page.click('.hero.continue'); await page.waitForSelector('.with-row'); await page.waitForTimeout(400);
  await page.click('.play-panel .track-btn:has-text("Alto 1")');
  console.log('together buttons:', await page.locator('.with-btn').allInnerTexts());
  await page.click('.with-btn:has-text("Alto 2")');
  await page.click('.start-btn:has-text("From the top")');
  await page.waitForTimeout(1500);
  let d = await dbg();
  console.log('playing both:', !d.paused, !d.partnerPaused, 'active', d.partnerActive, 'gap', Math.abs(d.time - d.partnerTime).toFixed(2));
  console.log('chat:', (await page.locator('.bubble').allTextContents()).slice(-1)[0]);
  console.log('mini:', await page.textContent('.mini-name'));
  await page.click('.speed-btn:has-text("70%")'); await page.waitForTimeout(800);
  d = await dbg(); console.log('speed 70%: partner rate', d.partnerRate, 'gap', Math.abs(d.time - d.partnerTime).toFixed(2));
  await page.click('.speed-btn:has-text("Normal")');
  await page.click('button:has-text("Back 5s")'); await page.waitForTimeout(600);
  d = await dbg(); console.log('after back 5s gap', Math.abs(d.time - d.partnerTime).toFixed(2));
  await page.click('.big-ctl:has-text("Stop")'); await page.waitForTimeout(300);
  d = await dbg(); console.log('after stop: main paused', d.paused, 'partner paused', d.partnerPaused);
  // typed command uses the pair too
  await page.fill('input.cmd', 'from the top'); await page.press('input.cmd', 'Enter'); await page.waitForTimeout(1200);
  d = await dbg(); console.log('typed command: both playing', !d.paused && !d.partnerPaused);
  // voice command: silent warm-up on the main player only, then both together
  await page.click('.big-ctl.mic'); await page.waitForTimeout(450);
  d = await dbg(); console.log('voice warm-up: silent', d.silent, 'partner paused', d.partnerPaused);
  await page.waitForTimeout(1800);
  d = await dbg(); console.log('voice after warm-up: both playing', !d.paused && !d.partnerPaused, 'gap', Math.abs(d.time - d.partnerTime).toFixed(2));
  // choosing "Nothing" -> one track
  await page.click('.with-btn:has-text("Nothing")'); await page.waitForTimeout(400);
  d = await dbg(); console.log('Nothing: main playing', !d.paused, 'partner paused', d.partnerPaused);
  await page.screenshot({ path: OUT + '/two-1.png' });
  // pair again, then switch the setting off in Help
  await page.click('.with-btn:has-text("Alto 2")');
  await page.click('.tabbar >> text=Help');
  await page.click('label:has-text("Let me play a second track")'); await page.waitForTimeout(300);
  d = await dbg(); console.log('setting off: partner paused', d.partnerPaused, 'active', d.partnerActive);
  console.log('errors:', errs.length ? errs : 'none');
  await b.close();
})();
