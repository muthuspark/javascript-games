<template>
  <article class="container py-4">
    <Breadcrumb :items="breadcrumbItems" />
    <header class="mb-4">
      <h1 class="mb-2">{{ game.title }}</h1>
      <p class="text-muted lead">{{ game.description }}</p>
      <div class="mb-3"><span v-for="category in game.categories" :key="category" class="badge bg-success me-2">{{ category }}</span></div>
    </header>
    <section id="game-reversi" class="reversi-game" aria-label="Reversi game">
      <div class="reversi-settings">
        <label>Opponent<select data-opponent><option value="computer">Computer</option><option value="local">Friend on this device</option></select></label>
        <label data-difficulty-field>Computer strength<select data-difficulty><option value="relaxed">Relaxed</option><option value="thoughtful">Thoughtful</option></select></label>
      </div>
      <div class="reversi-scoreboard" aria-label="Disc counts">
        <div><i class="reversi-score-disc" aria-hidden="true"></i><span data-black-label>You · black</span><strong data-black>2</strong></div>
        <div><i class="reversi-score-disc white" aria-hidden="true"></i><span data-white-label>Computer · white</span><strong data-white>2</strong></div>
      </div>
      <div class="reversi-actions"><button type="button" data-new>New game</button><button type="button" data-undo disabled>Undo turn</button></div>
      <p id="reversi-instructions" class="reversi-instructions">Place a disc on a dotted square. Trap a line of opposing discs between yours to flip it. Finish with the most discs.</p>
      <div class="reversi-board" role="group" aria-label="Reversi board, eight rows and eight columns" aria-describedby="reversi-instructions"></div>
      <p class="reversi-status" data-status role="status" aria-live="polite">Black moves first. Choose a dotted square.</p>
      <p class="reversi-note">Use arrow keys to explore the board, then Enter or Space to place a disc. A small orange dot marks the last move. Turns pass automatically when no legal move is available.</p>
    </section>
    <GameFaqs :faqs="game.faqs" />
    <RelatedGames :currentSlug="game.slug" :categories="game.categories" />
  </article>
</template>

<script setup>
import { games } from '../../data/games.js'
import { useGameLoader } from '../../composables/useGameLoader.js'
import { useGameSeo } from '../../composables/useGameSeo.js'
import Breadcrumb from '../../components/Breadcrumb.vue'
import GameFaqs from '../../components/GameFaqs.vue'
import RelatedGames from '../../components/RelatedGames.vue'

const game = {
  ...games.find(game => game.slug === "reversi"),
  metaDescription: "Play Reversi online free against the computer or a friend. Two computer strengths, legal move guides, disc animations, and undo. No download needed.",
  keywords: ["reversi", "disc flipping game", "strategy game", "two player board game"],
  faqs: [
  {
    "question": "How do you play Reversi?",
    "answer": "Black moves first. Place a disc so that one or more opposing discs form an unbroken horizontal, vertical, or diagonal line between the new disc and another of your discs. Every trapped line flips to your color. You must capture at least one disc each turn."
  },
  {
    "question": "What happens if I cannot move?",
    "answer": "Your turn passes automatically when you have no legal move. If neither player can move, the game ends, even when empty squares remain. The player with the most discs wins; equal counts are a draw."
  },
  {
    "question": "Can I play with a friend?",
    "answer": "Choose Friend on this device to take turns on the same board. Changing opponent starts a new game. Against the computer, you play black and move first. Relaxed chooses random legal moves; Thoughtful looks ahead and values position and mobility."
  },
  {
    "question": "What does Undo turn do?",
    "answer": "Against the computer, Undo turn restores the position before your last move, including any computer replies. With a friend, it undoes one move. You can also undo while the computer is thinking. New game resets the board."
  }
],
}
const breadcrumbItems = [
  { name: 'Home', path: '/' },
  { name: 'Games', path: '/' },
  { name: "Reversi", path: '/posts/reversi/' },
]
useGameLoader(game.slug, "return window.mountReversi();")
useGameSeo(game)
</script>
