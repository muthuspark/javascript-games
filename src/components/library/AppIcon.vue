<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name] || paths.spark" />
  </svg>
</template>
<script setup>
defineProps({ name: String, size: { type: [Number, String], default: 20 } });
const paths = {
  search: "m21 21-4.5-4.5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  chevron: "m8 4 8 8-8 8",
  heart:
    "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
  shuffle:
    "m16 3 4 4-4 4m0 2 4 4-4 4M4 7h3c4 0 6 10 10 10h3M4 17h3c1.5 0 3-2 4-4m2-2c1-2 2.5-4 4-4h3",
  spark: "m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  clock: "M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12M6 18 18 6",
  reset: "M3 10a9 9 0 1 1 1.5 7M3 4v6h6",
  code: "m8 5-7 7 7 7m8-14 7 7-7 7m-3-16-2 18",
  bolt: "m13 2-9 12h7l-1 8 10-12h-8l1-8Z",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  external: "M14 3h7v7m0-7L10 14M10 3H3v18h18v-7",
};
</script>
