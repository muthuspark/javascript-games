<template>
  <div class="quick-puzzle" :class="{ 'is-solved': solved }">
    <div class="puzzle-topline">
      <span><span class="live-dot"></span> A LITTLE WARM-UP</span
      ><span class="puzzle-number">01 / LIGHTS OUT</span>
    </div>
    <div class="puzzle-head">
      <h2>{{ solved ? "Nicely done!" : "A bright little challenge." }}</h2>
      <span class="puzzle-spark" aria-hidden="true">✳</span>
    </div>
    <p class="puzzle-instruction" aria-live="polite">
      {{
        solved
          ? `All lights out in ${moves} moves. Ready for another?`
          : "Can you turn all the lights off?"
      }}
    </p>
    <div
      class="mini-board"
      role="group"
      aria-label="Lights Out warm-up, 3 by 3 board"
    >
      <button
        v-for="(light, index) in lights"
        :key="index"
        class="light-tile"
        :class="{ lit: light }"
        :disabled="solved"
        :aria-label="`Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}`"
        :aria-pressed="light"
        @click="play(index)"
      >
        <AppIcon v-if="light" name="sun" :size="30" /><span
          v-else
          class="tile-dot"
        ></span>
      </button>
    </div>
    <div class="puzzle-bottom">
      <span
        ><b>{{ String(moves).padStart(2, "0") }}</b> moves</span
      ><button class="puzzle-reset" @click="reset">
        <AppIcon name="reset" :size="16" />
        {{ solved ? "Try another" : "Start over" }}
      </button>
    </div>
    <p class="puzzle-tip">Tap a tile. Its neighbors flip, too.</p>
  </div>
</template>
<script setup>
import { ref, computed } from "vue";
import AppIcon from "./AppIcon.vue";
const lights = ref(Array(9).fill(false));
const moves = ref(0);
let puzzle = 0;
const patterns = [
  [0, 4, 8],
  [1, 6, 8],
  [2, 3, 7],
];
function flip(index) {
  const row = Math.floor(index / 3),
    col = index % 3;
  for (const [r, c] of [
    [row, col],
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ]) {
    if (r >= 0 && r < 3 && c >= 0 && c < 3)
      lights.value[r * 3 + c] = !lights.value[r * 3 + c];
  }
}
function setup() {
  lights.value = Array(9).fill(false);
  patterns[puzzle % patterns.length].forEach(flip);
  moves.value = 0;
}
const solved = computed(
  () => moves.value > 0 && lights.value.every((value) => !value),
);
function play(index) {
  if (solved.value) return;
  flip(index);
  moves.value++;
}
function reset() {
  if (solved.value) puzzle++;
  setup();
}
setup();
</script>
