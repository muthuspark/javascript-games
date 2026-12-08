// Browser-level regression checks without a test framework dependency.
// Run against a local dev/preview server: TEST_URL=http://localhost:5173 npm run test:ui
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const base = process.env.TEST_URL || "http://localhost:5173";
let chromePath = process.env.CHROME_PATH;
if (!chromePath) {
  try {
    chromePath = execFileSync("which", ["google-chrome"], {
      encoding: "utf8",
    }).trim();
  } catch {
    chromePath = execFileSync("which", ["chromium"], {
      encoding: "utf8",
    }).trim();
  }
}
const profile = await mkdtemp(join(tmpdir(), "brain-library-test-"));
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let ws;
let id = 0;
const pending = new Map();
const errors = [];
let session;
const send = (method, params = {}, browser = false) =>
  new Promise((resolve, reject) => {
    const messageId = ++id;
    const timer = setTimeout(() => {
      pending.delete(messageId);
      reject(new Error(`Timed out: ${method}`));
    }, 15000);
    pending.set(messageId, {
      resolve: (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      reject,
    });
    ws.send(
      JSON.stringify({
        id: messageId,
        method,
        params,
        ...(!browser && session ? { sessionId: session } : {}),
      }),
    );
  });
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}
async function waitFor(expression) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error(`Condition failed: ${expression}`);
}
async function navigate(path = "/") {
  await send("Page.navigate", { url: base + path });
  await waitFor(
    `!!document.querySelector('.site-nav') && document.readyState === 'complete'`,
  );
  await delay(200);
}
const click = (selector) =>
  evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
const setInput = (value) =>
  evaluate(
    `(() => { const el = document.querySelector('.search-box input'); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); })()`,
  );
const cards = () =>
  evaluate(`document.querySelectorAll('.library-card').length`);
function pass(name) {
  console.log(`PASS ${name}`);
}
try {
  let port;
  for (let i = 0; i < 100; i++) {
    try {
      port = (
        await readFile(join(profile, "DevToolsActivePort"), "utf8")
      ).split("\n")[0];
      break;
    } catch {
      await delay(100);
    }
  }
  if (!port) throw new Error("Chrome did not start");
  const version = await (
    await fetch(`http://127.0.0.1:${port}/json/version`)
  ).json();
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      const entry = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error
        ? entry.reject(new Error(msg.error.message))
        : entry.resolve(msg.result);
    }
    if (
      msg.method === "Runtime.consoleAPICalled" &&
      msg.params.type === "warning"
    ) {
      const warning = msg.params.args.map((arg) => arg.value || "").join(" ");
      if (/hydration/i.test(warning)) errors.push(warning);
    }
    if (msg.method === "Runtime.exceptionThrown")
      errors.push(
        msg.params.exceptionDetails.exception?.description ||
          msg.params.exceptionDetails.text,
      );
  };
  const target = await send(
    "Target.createTarget",
    { url: "about:blank" },
    true,
  );
  session = (
    await send(
      "Target.attachToTarget",
      { targetId: target.targetId, flatten: true },
      true,
    )
  ).sessionId;
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await navigate();
  assert.equal(await cards(), 30);
  pass("all 30 games render");
  const loadedFonts = await evaluate(
    "document.fonts.ready.then(() => [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family))",
  );
  assert.ok(loadedFonts.includes("DM Sans"));
  assert.ok(loadedFonts.includes("Anybody"));
  pass("local display and body fonts load");
  await setInput("minesweeper");
  await waitFor(`document.querySelectorAll('.library-card').length === 1`);
  assert.equal(
    await evaluate(`document.querySelector('.library-card h3').textContent`),
    "Minesweeper",
  );
  pass("search narrows the library");
  await setInput("qzxnonexistent");
  await waitFor(`!!document.querySelector('.library-empty')`);
  await click(".library-empty button");
  await waitFor(`document.querySelectorAll('.library-card').length === 30`);
  pass("empty state recovers");
  await evaluate(
    `Array.from(document.querySelectorAll('.category-tabs button')).find(el => el.textContent.trim() === 'Memory').click()`,
  );
  await waitFor(`document.querySelectorAll('.library-card').length === 2`);
  pass("category filtering");
  await click(".category-tabs button");
  await evaluate(
    `(() => { const el=document.querySelector('.results-line select'); el.value='az'; el.dispatchEvent(new Event('change', {bubbles:true})); })()`,
  );
  await waitFor(
    `document.querySelector('.library-card h3').textContent === '2048'`,
  );
  pass("alphabetical sorting");
  await click(".library-card .save-game");
  await click(".favorites-filter");
  await waitFor(
    `document.querySelectorAll('.library-card').length === 1 && location.search.includes('favorites')`,
  );
  await navigate("/?view=favorites#collection");
  assert.equal(await cards(), 1);
  pass("favorites survive reload");
  await click(".library-card .save-game");
  await waitFor(`!!document.querySelector('.library-empty')`);
  pass("removing final favorite shows helpful empty state");
  await navigate("/?q=minesweeper");
  assert.equal(await cards(), 1);
  pass("search URL works");
  await navigate();
  for (const index of [0, 4, 8])
    await evaluate(
      `document.querySelectorAll('.mini-board button')[${index}].click()`,
    );
  await waitFor(`!!document.querySelector('.quick-puzzle.is-solved')`);
  assert.match(
    await evaluate(`document.querySelector('.puzzle-instruction').textContent`),
    /3 moves/,
  );
  await click(".puzzle-reset");
  await waitFor(`!document.querySelector('.quick-puzzle.is-solved')`);
  pass("warm-up can be solved and replayed");
  await send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "/",
    code: "Slash",
  });
  assert.equal(
    await evaluate(
      `document.activeElement === document.querySelector('.search-box input')`,
    ),
    true,
  );
  pass("keyboard search shortcut");
  await click('.game-card-link[href="/posts/sudoku/"]');
  await waitFor(`location.pathname === '/posts/sudoku/'`);
  await waitFor(`document.querySelectorAll('#grid > *').length > 0`);
  pass("normal card click opens and initializes the game");
  await click(".site-brand");
  await waitFor(`!!document.querySelector('.recent-games')`);
  assert.match(
    await evaluate(`document.querySelector('.recent-games').textContent`),
    /Sudoku/,
  );
  pass("game initializes and recently played is recorded");
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await delay(150);
    assert.equal(
      await evaluate(`document.documentElement.scrollWidth <= innerWidth`),
      true,
      `${width}px overflow`,
    );
  }
  pass("no horizontal overflow at six widths, including 320px");
  await navigate("/?view=favorites");
  assert.equal(
    await evaluate(`document.querySelector('.library-empty') !== null`),
    true,
  );
  await evaluate(
    `localStorage.setItem('brain-busters:favorites','invalid json')`,
  );
  await navigate("/?view=favorites");
  assert.equal(await cards(), 0);
  pass("corrupt storage handled safely");
  // 2048: exercise the actual runtime, storage, controls, and route cleanup.
  const seed2048 = async (board, score = 0, best = score) => {
    await evaluate(`localStorage.setItem('brain-busters:2048', JSON.stringify(${JSON.stringify({ board, score, best, continued: false })}))`);
    await navigate('/posts/2048/');
    await waitFor(`document.querySelector('#game-2048')?.dataset.state === 'playing'`);
  };
  const board2048 = () => evaluate(`[...document.querySelectorAll('.tile-2048')].map(el => Number(el.dataset.value))`);
  const initial2048 = [2, 2, 4, 0, ...Array(12).fill(0)];
  await seed2048(initial2048);
  await evaluate(`document.querySelector('.board-2048').focus()`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft' });
  const motion2048 = await evaluate(`(async () => {
    const flights = [...document.querySelectorAll('.tile-flight-2048')];
    const animations = flights.map(tile => tile.getAnimations()[0]);
    animations.forEach(animation => { animation.pause(); animation.currentTime = 0; });
    const start = flights.map(tile => tile.getBoundingClientRect().x);
    animations.forEach(animation => { animation.currentTime = 85; });
    const middle = flights.map(tile => tile.getBoundingClientRect().x);
    animations.forEach(animation => { animation.currentTime = 170; });
    const end = flights.map(tile => tile.getBoundingClientRect().x);
    animations.forEach(animation => animation.play());
    return {count: flights.length, start, middle, end};
  })()`);
  assert.equal(motion2048.count, 3);
  assert.ok(motion2048.middle[1] < motion2048.start[1] && motion2048.middle[1] > motion2048.end[1], 'merging tile passes through intermediate positions');
  await waitFor(`!document.querySelector('.board-2048').dataset.animating`);
  assert.equal(await evaluate(`document.querySelectorAll('.tile-flight-2048').length`), 0);
  assert.equal(await evaluate(`[...document.querySelectorAll('.tile-face-2048')].every(el => getComputedStyle(el).visibility === 'visible')`), true);
  pass('2048 tiles slide through intermediate positions and settle cleanly');
  assert.deepEqual((await board2048()).slice(0, 2), [4, 4]);
  assert.equal(await evaluate(`document.querySelector('[data-score]').textContent`), '4');
  const after2048 = await board2048();
  await navigate('/posts/2048/');
  await waitFor(`document.querySelector('#game-2048')?.dataset.state === 'playing'`);
  assert.deepEqual(await board2048(), after2048);
  await click('[data-undo]');
  assert.deepEqual(await board2048(), initial2048);
  assert.equal(await evaluate(`document.querySelector('[data-best]').textContent`), '4');
  assert.equal(await evaluate(`document.querySelector('[data-undo]').disabled`), true);
  pass('2048 keyboard merges, save/reload, exact undo, and best score');

  await seed2048([1024, 1024, ...Array(14).fill(0)]);
  await click('[data-direction="left"]');
  await waitFor(`document.querySelector('#game-2048').dataset.state === 'won'`);
  assert.equal(await evaluate(`document.querySelector('[data-continue]').hidden`), false);
  await click('[data-continue]');
  await waitFor(`document.querySelector('#game-2048').dataset.state === 'playing'`);
  await click('[data-new]');
  assert.equal((await board2048()).filter(Boolean).length, 2);
  assert.equal(await evaluate(`document.querySelector('[data-score]').textContent`), '0');
  assert.equal(await evaluate(`document.querySelector('[data-best]').textContent`), '2048');
  pass('2048 win, continue, and new game retain best score');

  const blocked2048 = [2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];
  await evaluate(`localStorage.setItem('brain-busters:2048', JSON.stringify({board: ${JSON.stringify(blocked2048)}, score: 50, best: 50, continued: false}))`);
  await navigate('/posts/2048/');
  await waitFor(`document.querySelector('#game-2048')?.dataset.state === 'over'`);
  assert.match(await evaluate(`document.querySelector('[data-status]').textContent`), /No moves left/);
  await click('[data-new]');
  await evaluate(`localStorage.setItem('brain-busters:2048', 'broken')`);
  await navigate('/posts/2048/');
  await waitFor(`document.querySelector('#game-2048')?.dataset.state === 'playing'`);
  assert.equal((await board2048()).filter(Boolean).length, 2);
  pass('2048 blocked-board feedback and corrupt storage recovery');

  await seed2048([2,2,0,0,...Array(12).fill(0)]);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await evaluate(`document.querySelector('.board-2048').scrollIntoView({block: 'center', behavior: 'instant'})`);
  const bounds2048 = await evaluate(`(() => {const r=document.querySelector('.board-2048').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`);
  const touchY = bounds2048.y + bounds2048.height / 2;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{x: bounds2048.x + bounds2048.width - 20, y: touchY}] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{x: bounds2048.x + 20, y: touchY}] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await waitFor(`document.querySelector('[data-score]').textContent === '4'`);
  pass('2048 real touch swipe merges tiles');
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await delay(100);
    assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth`), true, `2048 overflow at ${width}`);
    const r = await evaluate(`(() => {const r=document.querySelector('.board-2048').getBoundingClientRect();return {w:r.width,h:r.height}})()`);
    assert.ok(Math.abs(r.w - r.h) < 1, 'board stays square');
    assert.equal(await evaluate(`[...document.querySelectorAll('.tile-2048')].every(el => { const r=el.getBoundingClientRect(); return Math.abs(r.width-r.height)<1; })`), true, 'every tile stays square');
    if (width === 390 && process.env.TEST_SCREENSHOT) {
      const { writeFile } = await import('node:fs/promises');
      await evaluate(`document.querySelector('.board-2048').scrollIntoView({block:'center',behavior:'instant'})`);
      const screenshot = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(process.env.TEST_SCREENSHOT.replace('.png', '-mobile.png'), Buffer.from(screenshot.data, 'base64'));
    }
  }
  pass('2048 square board and no overflow at five screen widths');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
  if (process.env.TEST_SCREENSHOT) {
    const { writeFile } = await import('node:fs/promises');
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(process.env.TEST_SCREENSHOT, Buffer.from(screenshot.data, 'base64'));
  }
  await click('.site-brand');
  await waitFor(`!!document.querySelector('.library-card')`);
  const saved2048 = await evaluate(`localStorage.getItem('brain-busters:2048')`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' });
  assert.equal(await evaluate(`localStorage.getItem('brain-busters:2048')`), saved2048);
  await setInput('2048');
  await waitFor(`document.querySelectorAll('.library-card').length === 1`);
  assert.equal(await evaluate(`!!document.querySelector('.art-2048-board')`), true);
  await click('.library-card .game-art-link');
  await waitFor(`document.querySelector('#game-2048')?.dataset.state === 'playing'`);
  await click('[data-new]');
  assert.equal((await board2048()).filter(Boolean).length, 2);
  pass('2048 catalog artwork, route cleanup, and return navigation');
  await seed2048([2,2,0,0,...Array(12).fill(0)]);
  await evaluate(`(() => {
    for (let turn=0; turn<24; turn++) document.querySelector('[data-direction="' + ['left','down','right','up'][turn%4] + '"]').click();
  })()`);
  await waitFor(`!document.querySelector('.board-2048').dataset.animating`);
  assert.equal(await evaluate(`document.querySelectorAll('.tile-flight-2048').length`), 0);
  await click('[data-direction="down"]');
  await click('[data-undo]');
  assert.equal(await evaluate(`document.querySelectorAll('.tile-flight-2048').length`), 0);
  await click('[data-direction="right"]');
  await click('[data-new]');
  assert.equal((await board2048()).filter(Boolean).length, 2);
  assert.equal(await evaluate(`document.querySelectorAll('.tile-flight-2048').length`), 0);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await click('[data-direction="left"]');
  await click('[data-direction="down"]');
  assert.equal(await evaluate(`document.querySelectorAll('.tile-flight-2048').length`), 0);
  await send('Emulation.setEmulatedMedia', { features: [] });
  pass('2048 rapid turns, undo/reset during motion, and reduced motion');
  const { checkNewGames } = await import('./check-new-games.mjs');
  await checkNewGames({ evaluate, navigate, click, waitFor, send, delay, pass });
  assert.deepEqual(errors, []);
  pass("no uncaught browser exceptions");
  console.log("Library checks passed.");
} finally {
  ws?.close();
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const stopped = new Promise((resolve) => chrome.once("exit", resolve));
    chrome.kill("SIGTERM");
    await stopped;
  }
  await rm(profile, {
    recursive: true,
    force: true,
    maxRetries: 4,
    retryDelay: 200,
  });
}
