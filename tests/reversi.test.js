import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
const context = { window: {} }
vm.runInNewContext(readFileSync(new URL('../public/posts/reversi/script.js', import.meta.url), 'utf8'), context)
const Game = context.window.ReversiState
const plain = value => JSON.parse(JSON.stringify(value))

test('standard opening and captures update turns and scores', () => {
  const game=new Game()
  assert.deepEqual(plain(game.score), {black:2,white:2})
  assert.deepEqual(plain(game.legalMoves.map(move=>move.index)), [19,26,37,44])
  assert.equal(game.play(0), null)
  assert.equal(game.play(27), null)
  assert.deepEqual(plain(game.play(19).flips), [27])
  assert.deepEqual(plain(game.score), {black:4,white:1})
  assert.equal(game.turn,-1)
  assert.deepEqual(plain(game.legalMoves.map(move=>move.index)), [18,20,34])
})

test('captures work in all eight directions and never wrap board edges', () => {
  const board=Array(64).fill(0)
  for(const [dr,dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
    board[(3+dr)*8+3+dc]=-1
    board[(3+dr*2)*8+3+dc*2]=1
  }
  assert.equal(Game.flips(board,27,1).length,8)
  const edge=Array(64).fill(0); edge[7]=-1; edge[8]=1
  assert.deepEqual(plain(Game.flips(edge,6,1)),[])
})

test('a player without legal moves passes; blocked boards and ties finish', () => {
  const game=new Game()
  game.board=Array(64).fill(1); game.board[0]=0; game.board[1]=-1; game.board[63]=0; game.board[62]=-1
  game.turn=1
  assert(game.play(0))
  assert.equal(game.turn,1)
  assert.equal(game.lastPass,-1)
  assert(game.play(63))
  assert.equal(game.over,true)
  assert.deepEqual(plain(game.score),{black:64,white:0})
  game.board=Array(64).fill(0); game.board[0]=1; game.board[1]=1
  assert.equal(game.over,true,'game can end before the board is full')
  game.board=Array.from({length:64},(_,i)=>i%2?1:-1)
  assert.equal(game.over,true)
  assert.deepEqual(plain(game.score),{black:32,white:32})
})

test('computer moves remain legal at both strengths throughout full matches', () => {
  for(const difficulty of ['relaxed','thoughtful']) {
    const game=new Game()
    let moves=0
    while(!game.over && moves<61) {
      const index=game.chooseMove(difficulty,()=>.4)
      assert(game.legalMoves.some(move=>move.index===index))
      const before=game.board.filter(Boolean).length
      assert(game.play(index))
      assert.equal(game.board.filter(Boolean).length,before+1)
      moves++
    }
    assert(game.over)
    assert(moves<=60)
    assert.equal(game.chooseMove(difficulty),null)
  }
})

test('snapshot undo restores independent board copies and thoughtful play values corners', () => {
  const game=new Game(), saved=game.snapshot()
  game.play(19); game.play(18); game.restore(saved)
  assert.deepEqual(plain(game.score),{black:2,white:2})
  game.board[0]=1
  assert.equal(saved.board[0],0)
  game.board=Array(64).fill(0); game.board[1]=-1; game.board[2]=1; game.board[19]=-1; game.board[27]=1
  game.turn=1
  assert.equal(game.chooseMove('thoughtful'),0)
})
