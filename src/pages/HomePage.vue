<template>
  <div class="library-page">
    <section
      class="library-hero page-wrap"
      aria-labelledby="hero-title"
      data-enter
    >
      <div class="hero-copy">
        <div class="eyebrow">
          <span class="tiny-flower" aria-hidden="true">✳</span> SMALL GAMES.
          GOOD TIMES.
        </div>
        <h1 id="hero-title">
          Give your brain<br />a little
          <span class="play-word"
            >play.<svg viewBox="0 0 240 20" aria-hidden="true">
              <path d="M5 13Q110-1 233 8M18 18Q120 6 220 14" /></svg
          ></span>
        </h1>
        <p>
          A few minutes, a fresh challenge, a little “aha.”{{ " "
          }}<span class="hero-description-rest"
            >Find your next favorite among {{ games.length }} free browser
            games.</span
          >
        </p>
        <div class="hero-actions">
          <a href="#collection" class="action-primary"
            >Find your game <AppIcon name="arrow" :size="19" /></a
          ><button class="action-secondary" @click="surprise">
            <AppIcon name="shuffle" :size="19" /> Surprise me
          </button>
        </div>
        <div class="hero-footnote">
          <span><AppIcon name="check" :size="15" /> Always free</span
          ><span><AppIcon name="check" :size="15" /> No downloads</span
          ><span><AppIcon name="check" :size="15" /> Just play</span>
        </div>
      </div>
      <div class="hero-playground">
        <span class="hero-doodle doodle-one" aria-hidden="true">✳</span
        ><QuickPuzzle /><span class="hero-doodle doodle-two" aria-hidden="true"
          >✦</span
        ><span class="handwritten" aria-hidden="true"
          >go on, give it a tap
          <svg viewBox="0 0 60 36">
            <path d="M2 30Q45 37 52 5m-12 7L53 3l3 16" /></svg
        ></span>
      </div>
    </section>
    <div class="library-promise">
      <div class="page-wrap">
        <span>YOUR DAILY DOSE OF <b>“ONE MORE GO.”</b></span
        ><span
          ><AppIcon name="grid" :size="17" /> {{ games.length }} games &
          counting</span
        ><span><AppIcon name="code" :size="18" /> Made for your browser</span
        ><span
          ><AppIcon name="heart" :size="17" /> Built for the fun of it</span
        >
      </div>
    </div>
    <section
      v-if="recentGames.length && !isFavorites && !query"
      class="recent-section page-wrap"
      aria-labelledby="recent-title"
    >
      <div class="recent-label">
        <AppIcon name="clock" :size="18" />
        <h2 id="recent-title">Another round?</h2>
        <span>Pick up a recent favorite.</span>
      </div>
      <div class="recent-games">
        <router-link
          v-for="game in recentGames"
          :key="game.slug"
          :to="`/posts/${game.slug}/`"
          ><GameArtwork :slug="game.slug" /><span>{{ game.shortTitle }}</span
          ><AppIcon name="arrow" :size="16"
        /></router-link>
      </div>
    </section>
    <section
      id="collection"
      class="collection page-wrap"
      aria-labelledby="collection-title"
    >
      <div class="collection-heading">
        <div>
          <div class="eyebrow">THE GOOD KIND OF SCREEN TIME</div>
          <h2 id="collection-title">
            {{
              isFavorites
                ? "Your little collection."
                : "What’s your kind of fun?"
            }}
          </h2>
          <p>
            {{
              isFavorites
                ? "All the games you’ve saved, ready for another round."
                : "A classic you love or something you haven’t tried. It’s all here."
            }}
          </p>
        </div>
        <label class="search-box"
          ><AppIcon name="search" :size="20" /><span class="visually-hidden"
            >Search games</span
          ><input
            ref="searchInput"
            v-model="query"
            type="search"
            placeholder="Find a game…"
            autocomplete="off"
            @keydown.esc="query = ''"
          /><kbd aria-hidden="true">/</kbd></label
        >
      </div>
      <div class="collection-toolbar">
        <div
          class="category-tabs"
          role="group"
          aria-label="Filter games by category"
        >
          <button
            v-for="category in categories"
            :key="category"
            :class="{ active: selectedCategory === category }"
            :aria-pressed="selectedCategory === category"
            @click="selectedCategory = category"
          >
            <AppIcon v-if="category === 'All games'" name="grid" :size="16" />{{
              category
            }}<span v-if="category === 'All games'" class="category-count">{{
              games.length
            }}</span>
          </button>
        </div>
        <button
          class="favorites-filter"
          :class="{ active: isFavorites }"
          :aria-pressed="isFavorites"
          @click="toggleFavorites"
        >
          <AppIcon name="heart" :size="17" /><span>Saved</span
          ><span v-if="favorites.length">{{ favorites.length }}</span>
        </button>
      </div>
      <div class="results-line">
        <span role="status" aria-live="polite"
          >{{ filteredGames.length }}
          {{ filteredGames.length === 1 ? "game" : "games"
          }}{{
            query
              ? ` matching “${query}”`
              : isFavorites
                ? " saved for later"
                : " to make your day"
          }}</span
        ><label
          >Sort by
          <select v-model="sortOrder" aria-label="Sort games">
            <option value="featured">Handpicked</option>
            <option value="az">Name: A to Z</option>
            <option value="za">Name: Z to A</option>
          </select></label
        >
      </div>
      <div v-if="filteredGames.length" class="games-grid">
        <GameCard
          v-for="game in filteredGames"
          :key="game.slug"
          :game="game"
          :saved="favorites.includes(game.slug)"
          @favorite="saveGame"
        />
      </div>
      <div v-else class="library-empty">
        <AppIcon
          :name="isFavorites && !favorites.length ? 'heart' : 'search'"
          :size="36"
        />
        <h3>
          {{
            isFavorites && !favorites.length
              ? "Keep the good ones close."
              : "No games found. Yet."
          }}
        </h3>
        <p>
          {{
            isFavorites && !favorites.length
              ? "Tap the heart on any game to start your own collection."
              : "Try a different name or category. Your next favorite is in here somewhere."
          }}
        </p>
        <button class="action-primary" @click="clearFilters">
          See all games <AppIcon name="arrow" :size="18" />
        </button>
      </div>
      <div v-if="filteredGames.length" class="collection-end">
        <span class="tiny-flower" aria-hidden="true">✳</span
        ><span>Made for curious minds. Yours included.</span
        ><button @click="surprise">
          Pick one for me <AppIcon name="shuffle" :size="16" />
        </button>
      </div>
    </section>
    <section class="play-note">
      <div class="page-wrap play-note-inner">
        <div class="note-mark" aria-hidden="true">✳</div>
        <div>
          <div class="eyebrow">NO BIG COMMITMENT. JUST A LITTLE PLAY.</div>
          <h2>A five-minute break<br />looks good on you.</h2>
        </div>
        <div>
          <p>
            No accounts to create. No apps to install.<br />Just thoughtfully
            made games, ready when you are.
          </p>
          <router-link to="/about" class="text-link"
            >Meet the maker <AppIcon name="arrow" :size="18"
          /></router-link>
        </div>
      </div>
    </section>
    <section class="faq-section page-wrap" aria-labelledby="faq-title">
      <div>
        <div class="eyebrow">A FEW THINGS TO KNOW</div>
        <h2 id="faq-title">Little questions.<br />Simple answers.</h2>
      </div>
      <div class="library-faqs">
        <details v-for="faq in faqs" :key="faq.question">
          <summary>{{ faq.question }}<span aria-hidden="true">+</span></summary>
          <p>{{ faq.answer }}</p>
        </details>
      </div>
    </section>
    <div
      class="save-announcement visually-hidden"
      role="status"
      aria-live="polite"
    >
      {{ saveMessage }}
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import { games, siteData } from "../data/games.js";
import { libraryGames, categories } from "../data/library.js";
import { useLibrary } from "../composables/useLibrary.js";
import GameCard from "../components/GameCard.vue";
import AppIcon from "../components/library/AppIcon.vue";
import QuickPuzzle from "../components/library/QuickPuzzle.vue";
import GameArtwork from "../components/library/GameArtwork.vue";
const route = useRoute(),
  router = useRouter();
const { favorites, recent, toggleFavorite } = useLibrary();
const selectedCategory = ref("All games");
// Match the pre-rendered catalog during hydration, then apply browser-only state.
const query = ref("");
const clientReady = ref(false);
const sortOrder = ref("featured"),
  searchInput = ref(null),
  saveMessage = ref("");
const isFavorites = computed(
  () => clientReady.value && route.query.view === "favorites",
);
const recentGames = computed(() =>
  recent.value
    .map((slug) => libraryGames.find((game) => game.slug === slug))
    .filter(Boolean),
);
const filteredGames = computed(() => {
  const terms = query.value
    .toLocaleLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const result = libraryGames.filter(
    (game) =>
      (!isFavorites.value || favorites.value.includes(game.slug)) &&
      (selectedCategory.value === "All games" ||
        game.group === selectedCategory.value) &&
      terms.every((term) =>
        `${game.shortTitle} ${game.description} ${game.group} ${game.categories.join(" ")}`
          .toLocaleLowerCase()
          .includes(term),
      ),
  );
  return sortOrder.value === "featured"
    ? result
    : result.sort((a, b) =>
        sortOrder.value === "az"
          ? a.shortTitle.localeCompare(b.shortTitle)
          : b.shortTitle.localeCompare(a.shortTitle),
      );
});
function surprise() {
  const pool = filteredGames.value.length ? filteredGames.value : libraryGames;
  router.push(`/posts/${pool[Math.floor(Math.random() * pool.length)].slug}/`);
}
function toggleFavorites() {
  router.replace({
    path: "/",
    query: isFavorites.value ? {} : { view: "favorites" },
    hash: "#collection",
  });
}
function clearFilters() {
  query.value = "";
  selectedCategory.value = "All games";
  router.replace({ path: "/", hash: "#collection" });
}
function saveGame(slug) {
  toggleFavorite(slug);
  const game = libraryGames.find((g) => g.slug === slug);
  saveMessage.value = `${game.shortTitle} ${favorites.value.includes(slug) ? "saved to" : "removed from"} favorites.`;
}
function onKey(event) {
  if (
    event.key === "/" &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(
      document.activeElement?.tagName,
    ) &&
    !document.activeElement?.isContentEditable
  ) {
    event.preventDefault();
    searchInput.value?.focus();
  }
}
onMounted(() => {
  clientReady.value = true;
  query.value = typeof route.query.q === "string" ? route.query.q : "";
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
// Homepage FAQs - defined before useHead to avoid reference error
const faqs = [
  {
    question: "Are these games free to play?",
    answer:
      "Yes! All the games are completely free to play. No downloads, no registration, and no hidden costs. Just open your browser and start playing.",
  },
  {
    question: "Do I need to download anything?",
    answer:
      "No downloads required. All games run directly in your web browser using JavaScript. They work on desktop computers, tablets, and mobile phones.",
  },
  {
    question: "Can I save my favorite games?",
    answer:
      "Yes. Tap the heart on a game to save it to your favorites. Your favorites and recently played games are stored in this browser, with no account needed.",
  },
  {
    question: "Which game should I start with?",
    answer:
      "If you are new to puzzle games, start with classics like Tic Tac Toe or Minesweeper. For more challenge, try Sudoku or Connect 4. The N-Queens and Knight's Tour are great for advanced players.",
  },
];

// SEO Head configuration
useHead({
  title:
    "Brain Busters - Free Online Puzzle Games | Sudoku, Minesweeper & More",
  meta: [
    { name: "description", content: siteData.description },
    {
      name: "keywords",
      content:
        "puzzle games, brain games, sudoku, minesweeper, tic tac toe, connect 4, word search, logic games, free online games",
    },
    {
      property: "og:title",
      content: "Brain Busters - Free Online Puzzle Games",
    },
    { property: "og:description", content: siteData.description },
    { property: "og:url", content: siteData.siteUrl },
    { property: "og:type", content: "website" },
    {
      name: "twitter:title",
      content: "Brain Busters - Free Online Puzzle Games",
    },
    { name: "twitter:description", content: siteData.description },
  ],
  link: [{ rel: "canonical", href: siteData.siteUrl + "/" }],
  script: [
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Brain Busters - Free Online Puzzle Games",
        description: siteData.description,
        url: siteData.siteUrl,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: games.map((game, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${siteData.siteUrl}/posts/${game.slug}/`,
            name: game.title,
          })),
        },
      }),
    },
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      }),
    },
  ],
});
</script>
