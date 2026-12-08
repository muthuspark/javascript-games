<template>
  <article class="container py-4">
    <Breadcrumb :items="breadcrumbItems" />
    <header class="mb-4">
      <h1 class="mb-2">{{ game.title }}</h1>
      <p class="text-muted lead">{{ game.description }}</p>
      <div class="mb-3"><span v-for="category in game.categories" :key="category" class="badge bg-success me-2">{{ category }}</span></div>
    </header>
    <section id="game-nonogram" class="nonogram-game" aria-label="Nonogram puzzle">
      <div class="nonogram-toolbar">
        <label>Choose a puzzle<select data-puzzle aria-label="Choose a puzzle"><option>Loading puzzles…</option></select></label>
        <strong class="nonogram-progress" data-progress>0 squares filled</strong>
      </div>
      <div class="nonogram-tools" role="group" aria-label="Drawing tool">
        <button type="button" data-mode="1" aria-pressed="true">Fill squares</button>
        <button type="button" data-mode="-1" aria-pressed="false">Mark empty ×</button>
      </div>
      <p id="nonogram-instructions" class="nonogram-instructions">Each number is a run of filled squares. Leave at least one empty square between runs. Tap a square again to clear it.</p>
      <div class="nonogram-board" role="group" aria-label="Picture puzzle grid with row and column clues" aria-describedby="nonogram-instructions"></div>
      <p class="nonogram-status" data-status role="status" aria-live="polite">Choose a puzzle and follow the clues to reveal the picture.</p>
      <div class="nonogram-actions">
        <button type="button" data-undo disabled>Undo</button>
        <button type="button" data-reset>Reset puzzle</button>
        <button type="button" data-next>Next puzzle</button>
      </div>
      <p class="nonogram-note">Keyboard: arrow keys to move, Enter or Space to use your tool, X to mark empty, Delete to clear. Right-click also marks empty. Progress saves in this browser when storage is available.</p>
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
  ...games.find(game => game.slug === "nonogram"),
  metaDescription: "Play Nonogram online free. Solve six original 5\u00d75 and 10\u00d710 picture logic puzzles with row and column clues, undo, empty marks, and saved progress.",
  keywords: ["nonogram", "picross", "picture logic puzzle", "griddlers", "logic game"],
  faqs: [
  {
    "question": "How do Nonogram clues work?",
    "answer": "Each clue lists the lengths of filled runs in its row or column, in order. A clue of 2 1 means two filled squares, at least one empty square, then one filled square. A zero means the entire line is empty. Use clues from both directions together."
  },
  {
    "question": "How do I mark empty squares?",
    "answer": "Choose Mark empty, then tap a square to add an X. Right-click or press X on a focused square to do the same. Tap again to clear that mark. Switch back to Fill squares when you want to fill cells."
  },
  {
    "question": "When is the puzzle complete?",
    "answer": "The puzzle is complete when every row and column matches its clues. You do not have to mark every empty square with an X. Green clue backgrounds indicate lines whose filled runs currently match."
  },
  {
    "question": "Are puzzles saved?",
    "answer": "Your selected puzzle and current squares are saved in this browser when local storage is available. Undo works for moves made since loading the page. Reset clears the current puzzle, and Next puzzle moves through the six puzzles."
  }
],
}
const breadcrumbItems = [
  { name: 'Home', path: '/' },
  { name: 'Games', path: '/' },
  { name: "Nonogram", path: '/posts/nonogram/' },
]
useGameLoader(game.slug, "return window.mountNonogram();")
useGameSeo(game)
</script>
