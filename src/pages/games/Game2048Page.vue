<template>
  <article class="container py-4">
    <Breadcrumb :items="breadcrumbItems" />
    <header class="mb-4">
      <h1 class="mb-2">{{ game.title }}</h1>
      <p class="text-muted lead">{{ game.description }}</p>
      <div class="mb-3">
        <span v-for="category in game.categories" :key="category" class="badge bg-success me-2">{{ category }}</span>
      </div>
    </header>

    <section id="game-2048" class="game-2048" aria-label="2048 game">
      <div class="toolbar-2048">
        <p class="goal-2048">Small tiles.<br><strong>Big possibilities.</strong></p>
        <div class="scores-2048">
          <div><span>Score</span><strong data-score>0</strong></div>
          <div><span>Best</span><strong data-best>0</strong></div>
        </div>
      </div>
      <div class="actions-2048">
        <button type="button" data-new>New game</button>
        <button type="button" data-undo disabled>Undo move</button>
      </div>
      <p id="instructions-2048" class="instructions-2048">Use arrow keys, WASD, or swipe to move. Equal tiles merge into one.</p>
      <div class="board-2048" tabindex="0" role="group" aria-label="2048 board, four rows and four columns" aria-describedby="instructions-2048">
        <span v-for="n in 16" :key="n" class="tile-2048" data-value="0"></span>
      </div>
      <p class="status-2048" data-status role="status" aria-live="polite" aria-atomic="true">Merge matching tiles to reach 2048.</p>
      <button type="button" data-continue hidden>Keep playing</button>
      <div class="directions-2048" role="group" aria-label="Move tiles">
        <button type="button" data-direction="left" aria-label="Move left">←</button>
        <button type="button" data-direction="up" aria-label="Move up">↑</button>
        <button type="button" data-direction="down" aria-label="Move down">↓</button>
        <button type="button" data-direction="right" aria-label="Move right">→</button>
      </div>
      <p class="save-note-2048">Your game and best score save automatically in this browser when storage is available.</p>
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
  ...games.find(game => game.slug === '2048'),
  metaDescription: 'Play 2048 online free. Merge number tiles with arrow keys or swipe. Includes undo, saved progress, and best scores. No download needed.',
  keywords: ['2048', '2048 game', 'number puzzle', 'tile merging game', 'logic game'],
  faqs: [
    { question: 'How do you play 2048?', answer: 'Move all tiles with the arrow keys, WASD, swipe gestures, or the direction buttons. Matching tiles combine when they meet: two 2s make 4, two 4s make 8, and so on. Reach a 2048 tile to win.' },
    { question: 'How does scoring work?', answer: 'Each merge adds the value of the new tile to your score. Merging two 8s earns 16 points. A new tile, usually a 2 and sometimes a 4, appears after each move that changes the board. The game ends when no moves remain.' },
    { question: 'Can I undo a move or keep playing after 2048?', answer: 'Undo move restores the board and score from before your last move, including removing the newly spawned tile. You can undo one move at a time. After reaching 2048, choose Keep playing to aim for higher tiles.' },
    { question: 'Is my game saved?', answer: 'Your current board, score, last move, and best score are saved in this browser when local storage is available. Return on the same browser to continue. Starting a new game keeps your best score.' },
  ],
}
const breadcrumbItems = [
  { name: 'Home', path: '/' },
  { name: 'Games', path: '/' },
  { name: '2048', path: '/posts/2048/' },
]
useGameLoader(game.slug, 'return window.mount2048();')
useGameSeo(game)
</script>
