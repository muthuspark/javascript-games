<template>
  <nav class="site-nav page-wrap" aria-label="Main navigation">
    <router-link to="/" class="site-brand" aria-label="Brain Busters home"
      ><span class="brand-symbol" aria-hidden="true">✳</span
      ><span
        >brain<span class="brand-second"
          >busters<span class="brand-period">.</span></span
        ></span
      ></router-link
    >
    <div class="site-nav-links">
      <router-link
        to="/#collection"
        :class="{
          'nav-current': route.path === '/' && !isFavorites,
        }"
        >The games
        <span class="nav-count">{{ games.length }}</span></router-link
      ><router-link
        to="/about"
        :class="{ 'nav-current': route.path === '/about' }"
        >Our story</router-link
      >
    </div>
    <router-link
      to="/?view=favorites#collection"
      class="nav-saved"
      :class="{ 'nav-current': isFavorites }"
      ><AppIcon name="heart" :size="18" /><span>Your favorites</span
      ><span v-if="favorites.length" class="nav-count">{{
        favorites.length
      }}</span></router-link
    >
  </nav>
</template>
<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { useLibrary } from "../composables/useLibrary.js";
import { games } from "../data/games.js";
import AppIcon from "./library/AppIcon.vue";
const route = useRoute();
const ready = ref(false);
const isFavorites = computed(
  () => ready.value && route.query.view === "favorites",
);
onMounted(() => {
  ready.value = true;
});
const { favorites } = useLibrary();
</script>
