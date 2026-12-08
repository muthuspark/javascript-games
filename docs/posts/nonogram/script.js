(() => {
  // Original, small picture puzzles. Clues are always derived from the artwork.
  const puzzles = [
    { id: 'heart', name: 'A little heart', rows: ['01110', '11111', '11111', '01110', '00100'] },
    { id: 'house', name: 'Home sweet home', rows: ['00100', '01110', '11111', '11011', '11011'] },
    { id: 'cup', name: 'Tea break', rows: ['00000', '11110', '10111', '11110', '01100'] },
    { id: 'tree', name: 'An evergreen', rows: ['0000110000', '0001111000', '0011111100', '0001111000', '0011111100', '0111111110', '0011111100', '0111111110', '0000110000', '0000110000'] },
    { id: 'mug', name: 'A warm mug', rows: ['0000000000', '0000000000', '0000000000', '0111111000', '0111111110', '0111111010', '0111111110', '0111111000', '0011110000', '0000000000'] },
    { id: 'rocket', name: 'Ready for launch', rows: ['0000110000', '0001111000', '0011111100', '0011001100', '0011001100', '0011111100', '0111111110', '1111111111', '0001001000', '0011001100'] },
  ];
  const runs = line => {
    const result = [];
    let count = 0;
    for (const value of [...line, 0]) {
      if (Number(value) === 1) count++;
      else if (count) { result.push(count); count = 0; }
    }
    return result.length ? result : [0];
  };
  const same = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);

  class NonogramState {
    static puzzles = puzzles;
    static runs = runs;

    constructor(id = 'heart') { this.load(id); }
    load(id) {
      this.puzzle = puzzles.find(puzzle => puzzle.id === id) || puzzles[0];
      this.size = this.puzzle.rows.length;
      this.rowClues = this.puzzle.rows.map(row => runs(row));
      this.colClues = Array.from({ length: this.size }, (_, col) => runs(this.puzzle.rows.map(row => row[col])));
      this.cells = Array(this.size ** 2).fill(0);
      this.history = [];
    }
    row(index) { return this.cells.slice(index * this.size, (index + 1) * this.size); }
    column(index) { return Array.from({ length: this.size }, (_, row) => this.cells[row * this.size + index]); }
    rowComplete(index) { return same(runs(this.row(index)), this.rowClues[index]); }
    colComplete(index) { return same(runs(this.column(index)), this.colClues[index]); }
    get solved() { return this.rowClues.every((_, i) => this.rowComplete(i)) && this.colClues.every((_, i) => this.colComplete(i)); }
    get filled() { return this.cells.filter(cell => cell === 1).length; }
    get target() { return this.rowClues.flat().reduce((sum, n) => sum + n, 0); }
    set(index, value) {
      if (this.solved || !Number.isInteger(index) || index < 0 || index >= this.cells.length || ![-1, 0, 1].includes(value) || this.cells[index] === value) return false;
      this.history.push({ index, value: this.cells[index] });
      this.cells[index] = value;
      return true;
    }
    undo() {
      const previous = this.history.pop();
      if (!previous) return false;
      this.cells[previous.index] = previous.value;
      return true;
    }
    reset() { this.cells.fill(0); this.history = []; }
    restore(saved) {
      if (!saved || !puzzles.some(puzzle => puzzle.id === saved.id)) return false;
      const size = puzzles.find(puzzle => puzzle.id === saved.id).rows.length;
      if (!Array.isArray(saved.cells) || saved.cells.length !== size ** 2 || !saved.cells.every(n => [-1, 0, 1].includes(n))) return false;
      this.load(saved.id);
      this.cells = [...saved.cells];
      return true;
    }
  }
  window.NonogramState = NonogramState;
  window.mountNonogram = () => {
    const root = document.getElementById('game-nonogram');
    if (!root) return;
    const state = new NonogramState();
    const controller = new AbortController(), options = { signal: controller.signal };
    const grid = root.querySelector('.nonogram-board');
    const select = root.querySelector('[data-puzzle]');
    const status = root.querySelector('[data-status]');
    const undo = root.querySelector('[data-undo]');
    let mode = 1, focused = 0;
    try { state.restore(JSON.parse(localStorage.getItem('brain-busters:nonogram'))); } catch { /* Optional storage. */ }
    select.replaceChildren(...puzzles.map((puzzle, index) => {
      const option = document.createElement('option');
      option.value = puzzle.id;
      option.textContent = `Puzzle ${index % 3 + 1} · ${puzzle.rows.length} × ${puzzle.rows.length}`;
      return option;
    }));
    const render = (rebuild = false) => {
      if (rebuild) {
        grid.style.setProperty('--size', state.size);
        grid.dataset.size = state.size;
        grid.replaceChildren();
        const corner = document.createElement('span');
        corner.className = 'nonogram-corner';
        corner.textContent = `${state.size} × ${state.size}`;
        grid.appendChild(corner);
        state.colClues.forEach((clue, index) => {
          const el = document.createElement('span');
          el.className = 'nonogram-clue column-clue';
          el.dataset.col = index;
          el.setAttribute('aria-label', `Column ${index + 1} clues: ${clue.join(', ')}`);
          clue.forEach(value => { const n = document.createElement('span'); n.textContent = value; el.appendChild(n); });
          grid.appendChild(el);
        });
        for (let row = 0; row < state.size; row++) {
          const clue = document.createElement('span');
          clue.className = 'nonogram-clue row-clue';
          clue.dataset.row = row;
          clue.textContent = state.rowClues[row].join(' ');
          clue.setAttribute('aria-label', `Row ${row + 1} clues: ${state.rowClues[row].join(', ')}`);
          grid.appendChild(clue);
          for (let col = 0; col < state.size; col++) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'nonogram-cell';
            button.dataset.index = row * state.size + col;
            button.classList.toggle('block-edge-right', (col + 1) % 5 === 0 && col < state.size - 1);
            button.classList.toggle('block-edge-bottom', (row + 1) % 5 === 0 && row < state.size - 1);
            grid.appendChild(button);
          }
        }
      }
      select.value = state.puzzle.id;
      grid.querySelectorAll('.nonogram-cell').forEach((cell, index) => {
        const value = state.cells[index];
        cell.dataset.value = value;
        cell.textContent = value === -1 ? '×' : '';
        cell.tabIndex = index === focused ? 0 : -1;
        cell.setAttribute('aria-label', `Row ${Math.floor(index / state.size) + 1}, column ${index % state.size + 1}: ${value === 1 ? 'filled' : value === -1 ? 'marked empty' : 'unknown'}`);
        cell.setAttribute('aria-pressed', value === 1 ? 'true' : 'false');
      });
      grid.querySelectorAll('[data-row]').forEach(clue => clue.classList.toggle('complete', state.rowComplete(Number(clue.dataset.row))));
      grid.querySelectorAll('[data-col]').forEach(clue => clue.classList.toggle('complete', state.colComplete(Number(clue.dataset.col))));
      undo.disabled = !state.history.length;
      root.dataset.state = state.solved ? 'won' : 'playing';
      root.querySelector('[data-progress]').textContent = `${state.filled} / ${state.target} filled`;
      status.textContent = state.solved ? `Picture complete: ${state.puzzle.name}! Every row and column matches.` : 'Read the clues, then fill the squares. Green clues match your current line.';
      try { localStorage.setItem('brain-busters:nonogram', JSON.stringify({ id: state.puzzle.id, cells: state.cells })); } catch { /* Continue without storage. */ }
    };
    const choose = (cell, value = mode) => {
      if (!cell) return;
      focused = Number(cell.dataset.index);
      if (state.set(focused, state.cells[focused] === value ? 0 : value)) render();
    };
    grid.addEventListener('click', event => choose(event.target.closest('.nonogram-cell')), options);
    grid.addEventListener('contextmenu', event => {
      const cell = event.target.closest('.nonogram-cell');
      if (cell) { event.preventDefault(); choose(cell, -1); }
    }, options);
    grid.addEventListener('focusin', event => {
      const cell = event.target.closest('.nonogram-cell');
      if (!cell) return;
      focused = Number(cell.dataset.index);
      grid.querySelectorAll('.nonogram-cell').forEach(button => { button.tabIndex = button === cell ? 0 : -1; });
    }, options);
    grid.addEventListener('keydown', event => {
      const cell = event.target.closest('.nonogram-cell');
      if (!cell || event.ctrlKey || event.metaKey || event.altKey) return;
      const index = Number(cell.dataset.index), row = Math.floor(index / state.size), col = index % state.size;
      const moves = { ArrowLeft: [row, Math.max(0, col - 1)], ArrowRight: [row, Math.min(state.size - 1, col + 1)], ArrowUp: [Math.max(0, row - 1), col], ArrowDown: [Math.min(state.size - 1, row + 1), col] };
      if (moves[event.key]) {
        event.preventDefault();
        const [r, c] = moves[event.key];
        grid.querySelector(`[data-index="${r * state.size + c}"]`).focus();
      } else if (event.key.toLowerCase() === 'x') { event.preventDefault(); choose(cell, -1); }
      else if (['Backspace', 'Delete'].includes(event.key)) { event.preventDefault(); if (state.set(index, 0)) render(); }
    }, options);
    root.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
      mode = Number(button.dataset.mode);
      root.querySelectorAll('[data-mode]').forEach(el => el.setAttribute('aria-pressed', String(el === button)));
    }, options));
    select.addEventListener('change', () => { state.load(select.value); focused = 0; render(true); }, options);
    undo.addEventListener('click', () => { if (state.undo()) render(); }, options);
    root.querySelector('[data-reset]').addEventListener('click', () => { state.reset(); render(); }, options);
    root.querySelector('[data-next]').addEventListener('click', () => {
      const index = puzzles.findIndex(puzzle => puzzle.id === state.puzzle.id);
      state.load(puzzles[(index + 1) % puzzles.length].id); focused = 0; render(true);
    }, options);
    render(true);
    return () => controller.abort();
  };
})();
