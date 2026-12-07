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
  assert.equal(await cards(), 27);
  pass("all 27 games render");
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
  await waitFor(`document.querySelectorAll('.library-card').length === 27`);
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
    `document.querySelector('.library-card h3').textContent === 'Binary Puzzle'`,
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
  await navigate("/posts/sudoku/");
  await waitFor(`document.querySelectorAll('#grid > *').length > 0`);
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
