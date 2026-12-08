(() => {
  const directions = [-1, 0, 1].flatMap(r => [-1, 0, 1].filter(c => r || c).map(c => [r, c]));
  const weights = [
    100,-25,10,5,5,10,-25,100, -25,-40,-2,-2,-2,-2,-40,-25,
    10,-2,5,1,1,5,-2,10, 5,-2,1,1,1,1,-2,5,
    5,-2,1,1,1,1,-2,5, 10,-2,5,1,1,5,-2,10,
    -25,-40,-2,-2,-2,-2,-40,-25, 100,-25,10,5,5,10,-25,100,
  ];
  class ReversiState {
    static flips(board, index, player) {
      if (!Number.isInteger(index) || index < 0 || index >= 64 || board[index]) return [];
      const captured = [], row = Math.floor(index / 8), col = index % 8;
      for (const [dr, dc] of directions) {
        let r = row + dr, c = col + dc;
        const line = [];
        while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === -player) {
          line.push(r * 8 + c); r += dr; c += dc;
        }
        if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === player) captured.push(...line);
      }
      return captured;
    }
    static moves(board, player) {
      const moves = [];
      board.forEach((value, index) => {
        if (!value) { const flips = this.flips(board, index, player); if (flips.length) moves.push({ index, flips }); }
      });
      return moves;
    }
    static apply(board, move, player) {
      const next = [...board];
      next[move.index] = player;
      move.flips.forEach(index => { next[index] = player; });
      return next;
    }
    constructor() { this.reset(); }
    reset() {
      this.board = Array(64).fill(0);
      this.board[27] = this.board[36] = -1;
      this.board[28] = this.board[35] = 1;
      this.turn = 1; this.lastMove = -1; this.lastPass = 0;
    }
    snapshot() { return { board: [...this.board], turn: this.turn, lastMove: this.lastMove, lastPass: this.lastPass }; }
    restore(snapshot) { this.board = [...snapshot.board]; this.turn = snapshot.turn; this.lastMove = snapshot.lastMove; this.lastPass = snapshot.lastPass; }
    get legalMoves() { return ReversiState.moves(this.board, this.turn); }
    get over() { return !this.legalMoves.length && !ReversiState.moves(this.board, -this.turn).length; }
    get score() { return { black: this.board.filter(n => n === 1).length, white: this.board.filter(n => n === -1).length }; }
    play(index) {
      const move = this.legalMoves.find(move => move.index === index);
      if (!move) return null;
      this.board = ReversiState.apply(this.board, move, this.turn);
      this.lastMove = index;
      this.lastPass = 0;
      this.turn *= -1;
      if (!this.legalMoves.length && ReversiState.moves(this.board, -this.turn).length) {
        this.lastPass = this.turn;
        this.turn *= -1;
      }
      return move;
    }
    static evaluate(board, player) {
      const moves = this.moves(board, player).length, otherMoves = this.moves(board, -player).length;
      const difference = board.reduce((sum, n) => sum + n * player, 0);
      if (!moves && !otherMoves) return difference === 0 ? 0 : Math.sign(difference) * 100000 + difference;
      return board.reduce((sum, n, i) => sum + n * player * weights[i], 0) + 8 * (moves - otherMoves);
    }
    static search(board, player, depth, alpha, beta) {
      const moves = this.moves(board, player);
      if (!depth || (!moves.length && !this.moves(board, -player).length)) return this.evaluate(board, player);
      if (!moves.length) return -this.search(board, -player, depth - 1, -beta, -alpha);
      let best = -Infinity;
      for (const move of moves.sort((a, b) => weights[b.index] - weights[a.index])) {
        const score = -this.search(this.apply(board, move, player), -player, depth - 1, -beta, -alpha);
        best = Math.max(best, score); alpha = Math.max(alpha, score);
        if (alpha >= beta) break;
      }
      return best;
    }
    chooseMove(difficulty = 'relaxed', random = Math.random) {
      const moves = this.legalMoves;
      if (!moves.length) return null;
      if (difficulty === 'relaxed') return moves[Math.floor(random() * moves.length)].index;
      let best = -Infinity, choice = moves[0].index;
      for (const move of moves) {
        const score = -ReversiState.search(ReversiState.apply(this.board, move, this.turn), -this.turn, 2, -Infinity, Infinity);
        if (score > best) { best = score; choice = move.index; }
      }
      return choice;
    }
  }
  window.ReversiState = ReversiState;
  window.mountReversi = () => {
    const root = document.getElementById('game-reversi');
    if (!root) return;
    const state = new ReversiState(), controller = new AbortController(), options = { signal: controller.signal };
    const grid = root.querySelector('.reversi-board'), status = root.querySelector('[data-status]');
    const mode = root.querySelector('[data-opponent]'), difficulty = root.querySelector('[data-difficulty]');
    const undo = root.querySelector('[data-undo]');
    const history = [];
    let timer, disposed = false, thinking = false, focused = 19;
    const cancelComputer = () => { clearTimeout(timer); thinking = false; };
    const cells = Array.from({ length: 64 }, (_, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'reversi-cell'; button.dataset.index = index;
      const disc = document.createElement('span'); disc.className = 'reversi-disc'; disc.setAttribute('aria-hidden', 'true');
      button.appendChild(disc);
      return button;
    });
    grid.replaceChildren(...cells);
    const render = (move) => {
      const legal = new Set(state.legalMoves.map(move => move.index));
      const computerTurn = mode.value === 'computer' && state.turn === -1 && !state.over;
      const score = state.score;
      root.querySelector('[data-black]').textContent = score.black;
      root.querySelector('[data-white]').textContent = score.white;
      root.querySelector('[data-white-label]').textContent = mode.value === 'computer' ? 'Computer · white' : 'White';
      root.querySelector('[data-black-label]').textContent = mode.value === 'computer' ? 'You · black' : 'Black';
      root.querySelector('[data-difficulty-field]').hidden = mode.value !== 'computer';
      cells.forEach((cell, index) => {
        const value = state.board[index];
        cell.dataset.value = value;
        cell.classList.toggle('legal', !computerTurn && legal.has(index));
        cell.classList.toggle('last-move', index === state.lastMove);
        cell.setAttribute('aria-label', `${'ABCDEFGH'[index % 8]}${Math.floor(index / 8) + 1}: ${value === 1 ? 'black' : value === -1 ? 'white' : legal.has(index) ? 'legal move' : 'empty'}`);
        cell.setAttribute('aria-disabled', String(computerTurn || !legal.has(index)));
        cell.tabIndex = index === focused ? 0 : -1;
        cell.classList.remove('disc-flipped', 'disc-placed');
      });
      if (move) {
        // Restart flip feedback on consecutive moves without moving the grid.
        void grid.offsetWidth;
        move.flips.forEach(index => cells[index].classList.add('disc-flipped'));
        cells[move.index].classList.add('disc-placed');
      }
      undo.disabled = !history.length;
      root.dataset.state = state.over ? 'over' : computerTurn ? 'thinking' : 'playing';
      root.dataset.turn = state.turn;
      if (state.over) {
        const winner = score.black === score.white ? 'A draw!' : score.black > score.white ? 'Black wins!' : 'White wins!';
        status.textContent = `Game over. ${winner} Black ${score.black}, white ${score.white}.`;
      } else {
        const passed = state.lastPass ? `${state.lastPass === 1 ? 'Black' : 'White'} has no legal move and passes. ` : '';
        status.textContent = passed + (computerTurn ? 'Computer is thinking…' : mode.value === 'computer' ? 'Your turn. Place a black disc on a dotted square.' : `${state.turn === 1 ? 'Black' : 'White'} to move. Choose a dotted square.`);
      }
    };
    const scheduleComputer = () => {
      if (disposed || mode.value !== 'computer' || state.turn !== -1 || state.over) return;
      thinking = true;
      timer = setTimeout(() => {
        if (disposed) return;
        const index = state.chooseMove(difficulty.value);
        thinking = false;
        if (index !== null) render(state.play(index));
        scheduleComputer(); // The computer may play again after a forced pass.
      }, 320);
    };
    const play = index => {
      if (thinking || state.over || (mode.value === 'computer' && state.turn !== 1)) return;
      const snapshot = state.snapshot();
      const move = state.play(index);
      if (!move) { status.textContent = 'That square is not a legal move. Choose a dotted square.'; return; }
      history.push(snapshot);
      render(move); scheduleComputer();
    };
    const restart = () => { cancelComputer(); state.reset(); history.length = 0; focused = 19; render(); };
    grid.addEventListener('click', event => {
      const cell = event.target.closest('.reversi-cell');
      if (cell) { focused = Number(cell.dataset.index); play(focused); }
    }, options);
    grid.addEventListener('focusin', event => {
      const cell = event.target.closest('.reversi-cell');
      if (!cell) return;
      focused = Number(cell.dataset.index);
      cells.forEach(button => { button.tabIndex = button === cell ? 0 : -1; });
    }, options);
    grid.addEventListener('keydown', event => {
      const cell = event.target.closest('.reversi-cell');
      if (!cell) return;
      const index = Number(cell.dataset.index), row = Math.floor(index / 8), col = index % 8;
      const moves = { ArrowLeft: [row, Math.max(0, col - 1)], ArrowRight: [row, Math.min(7, col + 1)], ArrowUp: [Math.max(0, row - 1), col], ArrowDown: [Math.min(7, row + 1), col] };
      if (!moves[event.key]) return;
      event.preventDefault(); const [r, c] = moves[event.key]; cells[r * 8 + c].focus();
    }, options);
    undo.addEventListener('click', () => {
      if (!history.length) return;
      cancelComputer(); state.restore(history.pop()); render();
    }, options);
    root.querySelector('[data-new]').addEventListener('click', restart, options);
    mode.addEventListener('change', restart, options);
    difficulty.addEventListener('change', () => {
      // Change strength without discarding an ongoing match.
      if (thinking) { cancelComputer(); scheduleComputer(); }
    }, options);
    render();
    return () => { disposed = true; cancelComputer(); controller.abort(); };
  };
})();
