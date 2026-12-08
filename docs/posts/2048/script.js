(() => {
  const SIZE = 4;
  const STORAGE_KEY = 'brain-busters:2048';

  // Each tile may merge once per turn. Read lines from the moving edge so
  // the same rule handles all four directions without mutating the input.
  class Game2048State {
    static slide(board, direction) {
      if (!['left', 'right', 'up', 'down'].includes(direction)) {
        return { board: [...board], gained: 0, changed: false, merged: [] };
      }
      const next = Array(16).fill(0), merged = [], movements = [];
      let gained = 0;
      for (let line = 0; line < SIZE; line++) {
        const indices = Array.from({ length: SIZE }, (_, offset) => {
          if (direction === 'left') return line * SIZE + offset;
          if (direction === 'right') return line * SIZE + SIZE - 1 - offset;
          if (direction === 'up') return offset * SIZE + line;
          return (SIZE - 1 - offset) * SIZE + line;
        });
        const tiles = indices.filter(i => board[i]).map(i => ({ from: i, value: board[i] }));
        let target = 0;
        for (let i = 0; i < tiles.length; i++) {
          let value = tiles[i].value;
          movements.push({ ...tiles[i], to: indices[target] });
          if (value === tiles[i + 1]?.value) {
            movements.push({ ...tiles[i + 1], to: indices[target] });
            value *= 2;
            gained += value;
            merged.push(indices[target]);
            i++;
          }
          next[indices[target++]] = value;
        }
      }
      return { board: next, gained, changed: next.some((n, i) => n !== board[i]), merged, movements };
    }

    static canMove(board) {
      return ['left', 'right', 'up', 'down'].some(direction => this.slide(board, direction).changed);
    }

    static validSnapshot(value) {
      return value && Array.isArray(value.board) && value.board.length === 16 &&
        value.board.every(n => Number.isSafeInteger(n) && (n === 0 || (n >= 2 && Number.isInteger(Math.log2(n))))) &&
        value.board.some(Boolean) && Number.isSafeInteger(value.score) && value.score >= 0 &&
        typeof value.continued === 'boolean';
    }

    constructor(random = Math.random) {
      this.random = random;
      this.reset();
    }

    reset() {
      this.board = Array(16).fill(0);
      this.score = 0;
      this.continued = false;
      this.previous = null;
      this.spawn();
      this.spawn();
    }

    snapshot() {
      return { board: [...this.board], score: this.score, continued: this.continued };
    }

    restore(snapshot) {
      this.board = [...snapshot.board];
      this.score = snapshot.score;
      this.continued = snapshot.continued;
    }

    spawn() {
      const empty = this.board.flatMap((value, index) => value ? [] : [index]);
      if (!empty.length) return;
      const index = empty[Math.floor(this.random() * empty.length)];
      this.board[index] = this.random() < 0.9 ? 2 : 4;
      return index;
    }

    get won() { return this.board.some(n => n >= 2048) && !this.continued; }
    get over() { return !Game2048State.canMove(this.board); }

    move(direction) {
      if (this.won || this.over) return null;
      const result = Game2048State.slide(this.board, direction);
      if (!result.changed) return null;
      this.previous = this.snapshot();
      this.board = result.board;
      this.score += result.gained;
      result.spawned = this.spawn();
      return result;
    }

    undo() {
      if (!this.previous) return false;
      this.restore(this.previous);
      this.previous = null;
      return true;
    }
  }

  window.Game2048State = Game2048State;
  window.mount2048 = () => {
    const root = document.getElementById('game-2048');
    if (!root) return;
    const state = new Game2048State();
    const board = root.querySelector('.board-2048');
    const status = root.querySelector('[data-status]');
    const undo = root.querySelector('[data-undo]');
    const keepPlaying = root.querySelector('[data-continue]');
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let best = 0, pointer = null, finishMotion = null;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved) {
        if (Number.isSafeInteger(saved.best) && saved.best >= 0) best = saved.best;
        if (Game2048State.validSnapshot(saved)) {
          state.restore(saved);
          if (Game2048State.validSnapshot(saved.previous)) state.previous = saved.previous;
        }
      }
    } catch { /* Storage is optional, including in private browsing. */ }

    const render = (result) => {
      // Settle the last turn before starting another, so fast inputs never
      // queue behind the animation or leave stale tiles on the board.
      finishMotion?.();
      const oldCells = [...board.querySelectorAll('.tile-2048')];
      const positions = oldCells.map(cell => ({ x: cell.offsetLeft, y: cell.offsetTop }));
      const animate = result && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      best = Math.max(best, state.score);
      board.replaceChildren(...state.board.map((value, index) => {
        const cell = document.createElement('span');
        cell.className = 'tile-2048';
        cell.dataset.value = value;
        if (value >= 128) cell.classList.add('tile-small');
        if (value > 2048) cell.classList.add('tile-beyond');
        const face = document.createElement('span');
        face.className = 'tile-face-2048';
        face.textContent = value || '';
        if (animate && value) face.style.visibility = 'hidden';
        cell.appendChild(face);
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 4) + 1}, column ${index % 4 + 1}: ${value || 'empty'}`);
        return cell;
      }));
      if (animate && positions.length === 16) {
        const cells = [...board.querySelectorAll('.tile-2048')];
        const flights = result.movements.map(({ from, to }) => {
          const tile = oldCells[from].cloneNode(true);
          tile.className = oldCells[from].className.replace('tile-2048', 'tile-flight-2048');
          tile.classList.remove('tile-merged', 'tile-spawned');
          tile.removeAttribute('aria-label');
          tile.setAttribute('aria-hidden', 'true');
          tile.style.left = `${positions[from].x}px`;
          tile.style.top = `${positions[from].y}px`;
          tile.style.width = `${cells[from].offsetWidth}px`;
          tile.style.height = `${cells[from].offsetHeight}px`;
          board.appendChild(tile);
          const dx = positions[to].x - positions[from].x;
          const dy = positions[to].y - positions[from].y;
          const animation = tile.animate([
            { transform: 'translate(0, 0)' },
            { transform: `translate(${dx}px, ${dy}px)` },
          ], { duration: 170, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
          return { tile, animation };
        });
        const finish = (completed = false) => {
          if (finishMotion !== finish) return;
          finishMotion = null;
          delete board.dataset.animating;
          flights.forEach(({ tile, animation }) => { animation.cancel(); tile.remove(); });
          cells.forEach(cell => { cell.firstElementChild.style.visibility = ''; });
          if (completed) {
            result.merged.forEach(index => cells[index].classList.add('tile-merged'));
            if (result.spawned !== undefined) cells[result.spawned].classList.add('tile-spawned');
          }
        };
        finishMotion = finish;
        board.dataset.animating = 'true';
        Promise.all(flights.map(({ animation }) => animation.finished)).then(() => finish(true), () => finish());
      }
      root.querySelector('[data-score]').textContent = state.score;
      root.querySelector('[data-best]').textContent = best;
      undo.disabled = !state.previous;
      keepPlaying.hidden = !state.won;
      status.textContent = state.won
        ? `You reached 2048! Score: ${state.score}. Keep playing to go higher.`
        : state.over ? `No moves left. Final score: ${state.score}. Undo your last move or start a new game.`
        : `Score: ${state.score}.${result?.gained ? ` Merged for ${result.gained} points.` : ''} Keep merging to reach 2048.`;
      root.dataset.state = state.won ? 'won' : state.over ? 'over' : 'playing';
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state.snapshot(), best, previous: state.previous }));
      } catch { /* Keep the game playable when storage is unavailable. */ }
    };
    const move = direction => {
      const result = state.move(direction);
      if (result) render(result);
    };
    root.querySelector('[data-new]').addEventListener('click', () => { state.reset(); render(); }, options);
    undo.addEventListener('click', () => { if (state.undo()) render(); }, options);
    keepPlaying.addEventListener('click', () => {
      state.continued = true;
      render();
      board.focus({ preventScroll: true });
    }, options);
    root.querySelectorAll('[data-direction]').forEach(button => {
      button.addEventListener('click', () => move(button.dataset.direction), options);
    });
    const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
    document.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      const direction = keys[event.key];
      if (!direction) return;
      // Let arrow keys scroll normally when focus is elsewhere on the page.
      if (event.target !== document.body && !root.contains(event.target)) return;
      event.preventDefault();
      move(direction);
    }, options);
    board.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      board.setPointerCapture(event.pointerId);
      board.focus({ preventScroll: true });
    }, options);
    board.addEventListener('pointerup', event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
      pointer = null;
      if (board.hasPointerCapture(event.pointerId)) board.releasePointerCapture(event.pointerId);
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      move(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
    }, options);
    board.addEventListener('pointercancel', () => { pointer = null; }, options);
    board.addEventListener('lostpointercapture', () => { pointer = null; }, options);
    render();
    return () => { finishMotion?.(); controller.abort(); };
  };
})();
