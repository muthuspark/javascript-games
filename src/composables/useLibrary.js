import { ref, onMounted } from "vue";
import { games } from "../data/games.js";
const favorites = ref([]);
const recent = ref([]);
let hydrated = false;
const validSlug = (slug) => games.some((game) => game.slug === slug);
function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? [...new Set(value.filter(validSlug))] : [];
  } catch {
    return [];
  }
}
function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Browsing still works when storage is unavailable. */
  }
}
function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  favorites.value = read("brain-busters:favorites");
  recent.value = read("brain-busters:recent").slice(0, 4);
  hydrated = true;
}
export function recordPlay(slug) {
  if (!validSlug(slug)) return;
  hydrate();
  recent.value = [slug, ...recent.value.filter((item) => item !== slug)].slice(
    0,
    4,
  );
  persist("brain-busters:recent", recent.value);
}
export function useLibrary() {
  onMounted(hydrate);
  function toggleFavorite(slug) {
    favorites.value = favorites.value.includes(slug)
      ? favorites.value.filter((item) => item !== slug)
      : [...favorites.value, slug];
    persist("brain-busters:favorites", favorites.value);
  }
  return { favorites, recent, toggleFavorite };
}
