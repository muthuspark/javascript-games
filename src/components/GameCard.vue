<template>
  <article class="library-card">
    <router-link
      :to="`/posts/${game.slug}/`"
      class="game-card-link"
      :aria-label="`Play ${game.shortTitle}`"
    >
      <div class="game-art-link">
        <GameArtwork :slug="game.slug" />
        <span v-if="game.slug === 'sudoku'" class="art-label"
          >THE CLASSICS</span
        >
        <span v-else-if="game.slug === 'minesweeper'" class="art-label"
          >FAN FAVORITE</span
        >
        <span class="art-play"><AppIcon name="arrow" :size="20" /></span>
      </div>
      <div class="game-card-copy">
        <div class="game-card-meta">
          <span>{{ game.detail }}</span
          ><span>FREE</span>
        </div>
        <h3>{{ game.shortTitle }}</h3>
        <p>{{ game.teaser }}</p>
      </div>
    </router-link>
    <button
      class="save-game"
      :class="{ saved }"
      :aria-pressed="saved"
      :aria-label="`${saved ? 'Remove' : 'Save'} ${game.shortTitle}${saved ? ' from favorites' : ' to favorites'}`"
      @click="$emit('favorite', game.slug)"
    >
      <AppIcon name="heart" :size="18" />
    </button>
  </article>
</template>
<script setup>
import GameArtwork from "./library/GameArtwork.vue";
import AppIcon from "./library/AppIcon.vue";
defineProps({ game: { type: Object, required: true }, saved: Boolean });
defineEmits(["favorite"]);
</script>
