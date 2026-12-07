import { ViteSSG } from "vite-ssg";
import App from "./App.vue";
import routes from "./router.js";
import { recordPlay } from "./composables/useLibrary.js";

export const createApp = ViteSSG(
  App,
  {
    routes,
    base: "/",
    scrollBehavior(to, from, savedPosition) {
      if (savedPosition) return savedPosition;
      if (to.hash) return { el: to.hash, top: 24 };
      if (to.path !== from.path) return { top: 0 };
    },
  },
  ({ router, isClient }) => {
    // Track page views on route change
    if (isClient) {
      router.afterEach((to) => {
        const gameSlug = to.path.match(/^\/posts\/([^/]+)/)?.[1];
        if (gameSlug) recordPlay(gameSlug);
        // Send page view to Google Analytics
        if (typeof gtag !== "undefined") {
          gtag("config", "G-BH3P7R68Z6", {
            page_path: to.fullPath,
          });
        }
      });
    }
  },
);
