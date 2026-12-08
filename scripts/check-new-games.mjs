import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

export async function checkNewGames({ evaluate, navigate, click, waitFor, send, delay, pass }) {
  const select = async (selector, value) => evaluate(`(() => {const el=document.querySelector(${JSON.stringify(selector)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const key = async (key, code = key) => {
    const windowsVirtualKeyCode = { Enter: 13, ' ': 32, ArrowRight: 39, Delete: 46, x: 88 }[key];
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, text: key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
  };
  const shot = async name => {
    if (!process.env.TEST_SCREENSHOT) return;
    const result = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(process.env.TEST_SCREENSHOT.replace('.png', `-${name}.png`), Buffer.from(result.data, 'base64'));
  };
  await navigate('/posts/nonogram/');
  await waitFor(`document.querySelectorAll('.nonogram-cell').length === 25`);
  await click('[data-mode="-1"]');
  await click('.nonogram-cell[data-index="0"]');
  assert.equal(await evaluate(`document.querySelector('.nonogram-cell').dataset.value`), '-1');
  await click('[data-mode="1"]');
  await click('.nonogram-cell[data-index="1"]');
  await click('[data-undo]');
  assert.equal(await evaluate(`document.querySelector('.nonogram-cell[data-index="1"]').dataset.value`), '0');
  await evaluate(`document.querySelector('.nonogram-cell[data-index="1"]').focus()`);
  await key('ArrowRight');
  assert.equal(await evaluate(`document.activeElement.dataset.index`), '2');
  await key('x', 'KeyX');
  assert.equal(await evaluate(`document.activeElement.dataset.value`), '-1');
  await key('Delete');
  await key('Enter');
  assert.equal(await evaluate(`document.activeElement.dataset.value`), '1');
  await key(' ', 'Space');
  assert.equal(await evaluate(`document.activeElement.dataset.value`), '0');
  await navigate('/posts/nonogram/');
  await waitFor(`document.querySelectorAll('.nonogram-cell').length === 25`);
  assert.equal(await evaluate(`document.querySelector('.nonogram-cell').dataset.value`), '-1');
  pass('Nonogram fill/mark tools, keyboard, undo, and saved progress');

  const puzzleIds = await evaluate(`NonogramState.puzzles.map(puzzle=>puzzle.id)`);
  for (const id of puzzleIds) {
    await select('[data-puzzle]', id);
    const completed = await evaluate(`(() => {
      const p=NonogramState.puzzles.find(p=>p.id===${JSON.stringify(id)});
      p.rows.join('').split('').forEach((value,index)=>{if(value==='1') document.querySelector('.nonogram-cell[data-index="'+index+'"]').click();});
      return {state:document.querySelector('#game-nonogram').dataset.state, complete:document.querySelectorAll('.nonogram-clue.complete').length,size:p.rows.length};
    })()`);
    assert.equal(completed.state, 'won', id);
    assert.equal(completed.complete, completed.size * 2);
    await click('[data-undo]');
    assert.equal(await evaluate(`document.querySelector('#game-nonogram').dataset.state`), 'playing');
    await click('[data-reset]');
    assert.equal(await evaluate(`[...document.querySelectorAll('.nonogram-cell')].every(el=>el.dataset.value==='0')`), true);
  }
  await click('[data-next]');
  assert.equal(await evaluate(`document.querySelector('[data-puzzle]').value`), 'heart');
  pass('all six Nonograms completed live; undo, reset, and next puzzle work');

  await select('[data-puzzle]', 'tree');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await evaluate(`document.querySelector('.nonogram-cell[data-index="4"]').scrollIntoView({block:'center',behavior:'instant'})`);
  let point = await evaluate(`(() => { const r=document.querySelector('.nonogram-cell[data-index="4"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await waitFor(`document.querySelector('.nonogram-cell[data-index="4"]').dataset.value==='1'`);
  await delay(150);
  await shot('nonogram-mobile');
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate(`document.documentElement.scrollWidth<=innerWidth`), true, `Nonogram overflow at ${width}`);
    assert.equal(await evaluate(`[...document.querySelectorAll('.nonogram-cell')].every(el=>{const r=el.getBoundingClientRect();return Math.abs(r.width-r.height)<1 && r.width>=20})`), true);
  }
  await evaluate(`document.querySelector('#game-nonogram').scrollIntoView({block:'start',behavior:'instant'})`);
  await shot('nonogram-desktop');
  await evaluate(`localStorage.setItem('brain-busters:nonogram','broken')`);
  await navigate('/posts/nonogram/');
  await waitFor(`document.querySelectorAll('.nonogram-cell').length===25`);
  assert.equal(await evaluate(`document.querySelector('[data-progress]').textContent`), '0 / 17 filled');
  pass('Nonogram real touch controls, mobile grid, and corrupt storage recovery');

  await navigate('/posts/reversi/');
  await waitFor(`document.querySelectorAll('.reversi-cell').length===64`);
  assert.equal(await evaluate(`document.querySelectorAll('.reversi-cell.legal').length`), 4);
  await evaluate(`document.querySelector('.reversi-cell[data-index="19"]').focus()`);
  await key('Enter');
  assert.equal(await evaluate(`document.querySelector('[data-black]').textContent`), '4');
  assert.equal(await evaluate(`document.querySelector('#game-reversi').dataset.state`), 'thinking');
  await click('.reversi-cell[data-index="18"]');
  assert.equal(await evaluate(`[...document.querySelectorAll('.reversi-cell')].filter(cell=>cell.dataset.value!=='0').length`), 5, 'cannot play twice while computer thinks');
  await waitFor(`document.querySelector('#game-reversi').dataset.state==='playing'`);
  assert.equal(await evaluate(`[...document.querySelectorAll('.reversi-cell')].filter(cell=>cell.dataset.value!=='0').length`), 6);
  await click('[data-undo]');
  assert.equal(await evaluate(`document.querySelector('[data-black]').textContent`), '2');
  assert.equal(await evaluate(`document.querySelector('[data-white]').textContent`), '2');
  await select('[data-difficulty]', 'thoughtful');
  await click('.reversi-cell[data-index="19"]');
  await waitFor(`document.querySelector('#game-reversi').dataset.state==='playing'`);
  await click('[data-undo]');
  await click('.reversi-cell[data-index="19"]');
  await click('[data-undo]');
  await delay(400);
  assert.equal(await evaluate(`document.querySelector('[data-black]').textContent`), '2');
  pass('Reversi opening, keyboard placement, both computer strengths, and undo during thinking');

  await select('[data-opponent]', 'local');
  assert.equal(await evaluate(`document.querySelector('[data-difficulty-field]').hidden`), true);
  const localMatch = await evaluate(`(() => {
    const reference=new ReversiState();let turns=0,passes=0;
    while(!reference.over && turns<61) {
      const index=reference.legalMoves[0].index;
      document.querySelector('.reversi-cell[data-index="'+index+'"]').click();
      reference.play(index);
      const shown=[...document.querySelectorAll('.reversi-cell')].map(cell=>Number(cell.dataset.value));
      if(JSON.stringify(shown)!==JSON.stringify(reference.board)) throw new Error('Board diverged at turn '+turns);
      if(Number(document.querySelector('#game-reversi').dataset.turn)!==reference.turn) throw new Error('Incorrect turn');
      if(reference.lastPass) passes++;
      turns++;
    }
    return {turns,passes,over:reference.over,score:reference.score,status:document.querySelector('[data-status]').textContent};
  })()`);
  assert(localMatch.over && localMatch.turns <= 60);
  assert(localMatch.passes > 0, 'full live match includes forced passes');
  assert.equal(await evaluate(`document.querySelector('#game-reversi').dataset.state`), 'over');
  assert.match(localMatch.status, /Game over/);
  await shot('reversi-finished');
  pass(`Reversi complete two-player match (${localMatch.turns} turns, ${localMatch.passes} automatic passes)`);

  await select('[data-opponent]', 'computer');
  await select('[data-difficulty]', 'relaxed');
  let humanTurns = 0;
  while (await evaluate(`document.querySelector('#game-reversi').dataset.state!=='over'`)) {
    const chosen = await evaluate(`(() => {const g=new ReversiState();g.board=[...document.querySelectorAll('.reversi-cell')].map(el=>Number(el.dataset.value));g.turn=1;return g.chooseMove('thoughtful');})()`);
    assert.notEqual(chosen, null);
    await click(`.reversi-cell[data-index="${chosen}"]`);
    await waitFor(`document.querySelector('#game-reversi').dataset.state!=='thinking'`);
    assert(++humanTurns <= 60);
  }
  const result = await evaluate(`document.querySelector('[data-status]').textContent`);
  assert.match(result, /Game over/);
  pass(`Reversi full game against the live computer (${humanTurns} human turns): ${result}`);
  await click('[data-new]');
  for (const width of [1440, 1024, 768, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate(`document.documentElement.scrollWidth<=innerWidth`), true, `Reversi overflow at ${width}`);
    assert.equal(await evaluate(`[...document.querySelectorAll('.reversi-cell')].every(el=>{const r=el.getBoundingClientRect();return Math.abs(r.width-r.height)<1})`), true);
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await evaluate(`document.querySelector('.reversi-board').scrollIntoView({block:'center',behavior:'instant'})`);
  point = await evaluate(`(() => {const r=document.querySelector('.reversi-cell[data-index="19"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await waitFor(`document.querySelector('#game-reversi').dataset.state==='playing' && document.querySelector('[data-undo]').disabled===false`);
  await delay(260);
  await shot('reversi-mobile');
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await click('[data-new]');
  await click('.reversi-cell[data-index="19"]');
  await click('.site-brand');
  await waitFor(`document.querySelector('.library-card')`);
  await delay(500);
  await evaluate(`document.querySelector('.game-card-link[href="/posts/reversi/"]').click()`);
  await waitFor(`document.querySelectorAll('.reversi-cell').length===64`);
  assert.equal(await evaluate(`document.querySelector('[data-black]').textContent`), '2');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await evaluate(`document.querySelector('#game-reversi').scrollIntoView({block:'start',behavior:'instant'})`);
  await shot('reversi-desktop');
  pass('Reversi touch placement, five viewport widths, reset, and navigation during computer thinking');
  await click('.site-brand');
  await waitFor(`document.querySelector('.library-card')`);
  assert.equal(await evaluate(`!!document.querySelector('.art-reversi-board') && !!document.querySelector('.art-nonogram-board')`), true);
  assert.equal(await evaluate(`document.querySelector('.nav-count').textContent.trim()`), '30');
  pass('both new catalog artworks and updated game count');
}
