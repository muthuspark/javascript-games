import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'

const context = { window: {} }
vm.runInNewContext(readFileSync(new URL('../public/posts/2048/script.js', import.meta.url), 'utf8'), context)
const Game = context.window.Game2048State
const rowBoard = row => [...row, ...Array(12).fill(0)]
const plain = value => JSON.parse(JSON.stringify(value))

test('tiles merge once per turn, skip gaps, and score every merge', () => {
  for (const [input, expected, points] of [
    [[2, 2, 2, 2], [4, 4, 0, 0], 8],
    [[2, 2, 4, 0], [4, 4, 0, 0], 4],
    [[2, 0, 2, 4], [4, 4, 0, 0], 4],
    [[4, 4, 8, 8], [8, 16, 0, 0], 24],
  ]) {
    const board = rowBoard(input)
    const result = Game.slide(board, 'left')
    assert.deepEqual(plain(result.board), rowBoard(expected))
    assert.equal(result.gained, points)
    assert.deepEqual(board, rowBoard(input), 'source board remains unchanged')
  }
})

test('all four directions merge toward the moving edge', () => {
  assert.deepEqual(plain(Game.slide(rowBoard([2, 2, 2, 0]), 'right').board), rowBoard([0, 0, 2, 4]))
  const board = [2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0]
  assert.deepEqual(plain(Game.slide(board, 'up').board), [4, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual(plain(Game.slide(board, 'down').board), [0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0])
})

test('only valid moves spawn, undo restores the exact previous board and score', () => {
  const game = new Game(() => 0)
  assert.equal(game.board.filter(Boolean).length, 2)
  game.board = rowBoard([2, 0, 0, 0])
  const before = plain(game.snapshot())
  assert.equal(game.move('left'), null)
  assert.equal(game.previous, null)
  assert.equal(game.board.filter(Boolean).length, 1)
  assert(game.move('right'))
  assert.equal(game.board.filter(Boolean).length, 2)
  assert(game.undo())
  assert.deepEqual(plain(game.snapshot()), before)
  assert.equal(game.undo(), false)
  game.board = rowBoard([4, 4, 0, 0])
  game.move('left')
  assert.equal(game.score, 8)
  game.undo()
  assert.equal(game.score, 0)
})

test('winning pauses play until continued; blocked boards end the game', () => {
  const game = new Game(() => 0)
  game.board = rowBoard([1024, 1024, 0, 0])
  game.move('left')
  assert.equal(game.won, true)
  assert.equal(game.score, 2048)
  assert.equal(game.move('down'), null)
  game.continued = true
  assert(game.move('down'))
  const blocked = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]
  game.board = blocked
  assert.equal(game.over, true)
  assert.equal(game.move('left'), null)
  blocked[15] = 4
  assert.equal(game.over, false, 'a full board with a possible merge is still playable')
})

test('saved data rejects malformed boards, scores, and flags', () => {
  const game = new Game(() => 0)
  const valid = game.snapshot()
  assert(Game.validSnapshot(valid))
  for (const bad of [null, {}, { ...valid, board: Array(16).fill(0) },
    { ...valid, board: Array(16).fill(3) }, { ...valid, board: [2] },
    { ...valid, score: -1 }, { ...valid, score: '8' }, { ...valid, continued: 'false' }]) {
    assert(!Game.validSnapshot(bad))
  }
  game.move('right')
  game.reset()
  assert.equal(game.score, 0)
  assert.equal(game.previous, null)
  assert.equal(game.continued, false)
})

test('animation paths preserve every source and converge at the correct merge destination', () => {
  const result = Game.slide(rowBoard([2, 0, 2, 4]), 'left')
  assert.deepEqual(plain(result.movements), [
    { from: 0, value: 2, to: 0 },
    { from: 2, value: 2, to: 0 },
    { from: 3, value: 4, to: 1 },
  ])
  assert.deepEqual(plain(result.merged), [0])
  const game = new Game(() => 0)
  game.board = rowBoard([2, 0, 2, 4])
  const turn = game.move('left')
  assert.equal(turn.spawned, 2)
  assert.equal(game.board[turn.spawned], 2)
})
