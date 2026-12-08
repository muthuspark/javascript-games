import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
const context = { window: {} }
vm.runInNewContext(readFileSync(new URL('../public/posts/nonogram/script.js', import.meta.url), 'utf8'), context)
const Game = context.window.NonogramState
const plain = value => JSON.parse(JSON.stringify(value))

test('run clues count separated groups and empty lines', () => {
  assert.deepEqual(plain(Game.runs([1,1,0,1,-1,1,1,1])), [2,1,3])
  assert.deepEqual(plain(Game.runs([0,-1,0])), [0])
  assert.deepEqual(plain(Game.runs('011110')), [4])
})

test('all six puzzles have consistent dimensions and solve through normal moves', () => {
  assert.equal(Game.puzzles.length, 6)
  for (const puzzle of Game.puzzles) {
    const game = new Game(puzzle.id)
    assert([5,10].includes(game.size))
    assert(puzzle.rows.every(row => row.length === game.size && /^[01]+$/.test(row)))
    assert.equal(game.solved, false)
    puzzle.rows.join('').split('').forEach((n, index) => { if(n === '1') assert(game.set(index, 1)) })
    assert.equal(game.solved, true, puzzle.id)
    assert.equal(game.filled, game.target)
    assert.equal(game.set(0, -1), false, 'completed pictures are protected')
    assert(game.undo())
    assert.equal(game.solved, false)
    game.reset()
    assert.equal(game.filled, 0)
    assert.equal(game.history.length, 0)
  }
})

test('marks, undo, bounds, and restored progress are safe', () => {
  const game = new Game()
  assert(game.set(0, -1)); assert(game.set(0, 1)); assert(game.undo())
  assert.equal(game.cells[0], -1)
  assert.equal(game.set(-1, 1), false)
  assert.equal(game.set(25, 1), false)
  assert.equal(game.set(1, 2), false)
  assert.equal(game.restore({id:'missing', cells:[]}), false)
  assert.equal(game.restore({id:'heart', cells:Array(25).fill(2)}), false)
  assert.equal(game.restore({id:'tree', cells:Array(100).fill(0)}), true)
  assert.equal(game.size, 10)
  assert.equal(game.undo(), false)
})

// Count solutions by row candidates and column-prefix pruning. This catches
// ambiguous clue sets before they reach players, independently of game logic.
function solutions(puzzle) {
  const n = puzzle.rows.length
  const rowClues = puzzle.rows.map(Game.runs)
  const colClues = Array.from({length:n}, (_,c) => Game.runs(puzzle.rows.map(row=>row[c])))
  const possibilities = clues => Array.from({length:2**n}, (_,mask) => Array.from({length:n}, (_,i)=>(mask>>i)&1))
    .filter(row=>JSON.stringify(Game.runs(row)) === JSON.stringify(clues))
  const rows=rowClues.map(possibilities), cols=colClues.map(possibilities)
  let count=0
  function visit(r, candidates) {
    if(count>=2) return
    if(r===n) {count++;return}
    for(const row of rows[r]) {
      const next=candidates.map((patterns,c)=>patterns.filter(pattern=>pattern[r]===row[c]))
      if(next.every(patterns=>patterns.length)) visit(r+1,next)
    }
  }
  visit(0,cols)
  return count
}
test('every published puzzle has exactly one solution', () => {
  for(const puzzle of Game.puzzles) assert.equal(solutions(puzzle), 1, puzzle.id)
})
