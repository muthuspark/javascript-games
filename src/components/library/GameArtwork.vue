<template>
  <div class="game-artwork" :class="`art-${slug}`" aria-hidden="true">
    <div v-if="slug === 'nonogram'" class="art-nonogram-board">
      <span v-for="(n, i) in '0111011111111110111000100'.split('')" :key="i" :class="{ painted: n === '1' }"></span>
    </div>
    <div v-else-if="slug === 'reversi'" class="art-reversi-board">
      <span v-for="(n, i) in 36" :key="i"><i v-if="[7, 8, 13, 14, 15, 20, 21, 26, 27].includes(i)" :class="{ white: [8, 14, 15, 21].includes(i) }"></i></span>
    </div>
    <div v-else-if="slug === '2048'" class="art-2048-board">
      <span v-for="(n, i) in [2, 4, '', '', 4, 8, 16, '', 8, 32, 64, '', 16, 128, 256, 2048]" :key="i" :data-value="n">{{ n }}</span>
    </div>
    <div
      v-else-if="
        ['sudoku', 'latin-square', 'magicsquare', 'binary-puzzle'].includes(
          slug,
        )
      "
      class="art-number-board"
      :class="{
        binary: slug === 'binary-puzzle',
        magic: slug === 'magicsquare',
      }"
    >
      <span
        v-for="(n, i) in numbers"
        :key="i"
        :class="{ 'number-accent': i === 7 || i === 12 }"
        >{{ n }}</span
      >
    </div>
    <div v-else-if="slug === 'minesweeper'" class="art-mine-board">
      <span
        v-for="(n, i) in mines"
        :key="i"
        :class="{ hidden: n === '', flag: n === '⚑', 'mine-two': n === 2 }"
        >{{ n }}</span
      >
    </div>
    <svg
      v-else-if="slug === 'hangman'"
      class="hangman-drawing"
      viewBox="0 0 180 140"
      fill="none"
    >
      <path
        d="M20 110h85M40 110V12h65v15m-65 5 20-20M105 53v27m0-19-16 12m16-12 16 12"
        stroke="currentColor"
        stroke-width="4"
        stroke-linecap="round"
      />
      <circle cx="105" cy="40" r="13" stroke="currentColor" stroke-width="3" />
      <path
        d="M28 132h20m12 0h20m12 0h20m12 0h20"
        stroke="#cb7749"
        stroke-width="4"
      />
      <text x="31" y="127" fill="currentColor" stroke="none" font-size="17">
        P
      </text>
      <text x="96" y="127" fill="currentColor" stroke="none" font-size="17">
        A
      </text>
    </svg>
    <div v-else-if="slug === 'typing-speed'" class="board-typing">
      <div>the quick <span>brown</span><i></i></div>
      <div class="keyboard-keys">
        <span
          v-for="key in 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('')"
          :key="key"
          >{{ key }}</span
        >
      </div>
    </div>
    <div v-else-if="slug === 'simon-says'" class="board-simon">
      <span v-for="n in 4" :key="n"></span><b>SIMON</b>
    </div>
    <div v-else-if="slug === 'reaction-time'" class="board-reaction">
      <AppIcon name="bolt" :size="42" /><span>Ready. Set.</span><b>Click!</b>
    </div>
    <div v-else-if="slug === 'whack-a-mole'" class="board-moles">
      <span v-for="n in 6" :key="n" :class="{ peeking: n === 2 || n === 6 }"
        ><b v-if="n === 2 || n === 6">•ᴥ•</b></span
      >
    </div>
    <div v-else-if="slug === 'set-game'" class="board-set">
      <span v-for="n in 3" :key="n"><i v-for="m in n" :key="m"></i></span>
    </div>
    <div v-else-if="slug === 'sokoban'" class="board-sokoban">
      <span
        v-for="(cell, i) in [
          '#',
          '#',
          '#',
          '#',
          '#',
          '#',
          '·',
          '▧',
          '',
          '#',
          '#',
          '',
          '',
          '▧',
          '#',
          '#',
          '●',
          '·',
          '',
          '#',
          '#',
          '#',
          '#',
          '#',
          '#',
        ]"
        :key="i"
        :class="{
          wall: cell === '#',
          crate: cell === '▧',
          target: cell === '·',
          player: cell === '●',
        }"
        >{{ cell === "#" ? "" : cell }}</span
      >
    </div>
    <div
      v-else-if="['word-search', 'hangman', 'typing-speed'].includes(slug)"
      class="art-words"
    >
      <span
        v-for="(letter, i) in letters"
        :key="i"
        :class="{ found: i >= 5 && i < 10 }"
        >{{ letter }}</span
      >
    </div>
    <div v-else-if="slug === 'connect4'" class="art-connect">
      <span
        v-for="(n, i) in 35"
        :key="i"
        :class="{
          coral: [17, 23, 24, 29, 30].includes(i),
          gold: [18, 25, 26, 31, 32, 33].includes(i),
        }"
      ></span>
    </div>
    <div v-else-if="slug === 'memory-match'" class="art-memory">
      <span
        v-for="(symbol, i) in ['✳', '◆', '●', '✳', '●', '◆']"
        :key="i"
        :class="{ covered: i === 1 || i === 4 }"
        >{{ i === 1 || i === 4 ? "?" : symbol }}</span
      >
    </div>
    <svg
      v-else-if="slug === 'maze'"
      class="art-maze"
      viewBox="0 0 220 160"
      fill="none"
    >
      <path
        d="M10 70V10h200v140H10V95M40 10v30h40V10m30 0v60H70v40H40V70H10m30 80v-10h60v-40h40V40h40v80h-40v30m70-80h-30m-40 0h-30M70 70V40m30 110v-20h20m60 20v-10"
        stroke="currentColor"
        stroke-width="7"
        stroke-linecap="square"
      />
      <path
        d="M10 83h45v42h30V84h40V25h70v110h-40v15"
        stroke="#d99d4e"
        stroke-width="4"
        stroke-linecap="round"
        stroke-dasharray="5 7"
      />
      <circle cx="10" cy="83" r="7" fill="#d99d4e" />
    </svg>
    <div
      v-else-if="['sliding-puzzle', 'sokoban'].includes(slug)"
      class="art-sliding"
    >
      <span
        v-for="(n, i) in [1, 2, 3, 4, 8, 5, 7, 6, '']"
        :key="i"
        :class="{ 'empty-tile': !n }"
        >{{ slug === "sokoban" && n ? "▧" : n }}</span
      >
    </div>
    <div v-else-if="slug === 'tic-tac-toe'" class="art-tictac">
      <span
        v-for="(n, i) in ['×', '○', '', '', '×', '○', '○', '', '×']"
        :key="i"
        :class="{ cross: n === '×' }"
        >{{ n }}</span
      >
    </div>
    <div
      v-else-if="['n-queens', 'knights-tour'].includes(slug)"
      class="art-chess"
    >
      <span
        v-for="(n, i) in 36"
        :key="i"
        :class="{ dark: (Math.floor(i / 6) + (i % 6)) % 2 === 0 }"
        >{{
          [7, 16, 26].includes(i) ? (slug === "n-queens" ? "♛" : "♞") : ""
        }}</span
      >
    </div>
    <div
      v-else-if="
        ['lights-out', 'simon-says', 'reaction-time', 'whack-a-mole'].includes(
          slug,
        )
      "
      class="art-lights"
    >
      <span
        v-for="(n, i) in 9"
        :key="i"
        :class="{ on: [0, 2, 4, 5, 8].includes(i) }"
        ><AppIcon :name="slug === 'reaction-time' ? 'bolt' : 'sun'" :size="24"
      /></span>
    </div>
    <div
      v-else-if="['mastermind', 'bulls-and-cows'].includes(slug)"
      class="board-mastermind"
    >
      <div v-for="(row, r) in 3" :key="r">
        <span
          v-for="(n, i) in 4"
          :key="i"
          :class="`peg-${(i + r * 2) % 4}`"
        ></span
        ><small>••<br />••</small>
      </div>
    </div>
    <div v-else-if="slug === 'nim'" class="board-nim">
      <div v-for="row in 3" :key="row">
        <span v-for="n in row + 2" :key="n"></span>
      </div>
    </div>
    <svg
      v-else-if="slug === 'tangram'"
      class="art-tangram"
      viewBox="0 0 180 180"
    >
      <path d="M0 0h180L90 90Z" fill="#ce6e47" />
      <path d="M0 0v180l90-90Z" fill="#e8b94f" />
      <path d="m180 0-90 90 45 45 45-45Z" fill="#6c9383" />
      <path d="m0 180 45-45 45 45Z" fill="#3b6457" />
      <path d="m45 135 45-45 45 45-45 45Z" fill="#edc8a5" />
      <path d="m90 180 45-45h45v45Z" fill="#ba6452" />
      <path d="m135 135 45-45v45Z" fill="#e1a263" />
    </svg>
    <div v-else-if="slug === 'hex'" class="board-hex">
      <span
        v-for="(n, i) in 25"
        :key="i"
        :class="{ 'hex-filled': [2, 6, 11, 17, 21].includes(i) }"
      ></span>
    </div>
    <div v-else class="art-dots">
      <span
        v-for="(n, i) in 16"
        :key="i"
        :class="{ joined: [0, 1, 4, 5, 6, 9].includes(i) }"
      ></span>
    </div>
  </div>
</template>
<script setup>
import { computed } from "vue";
import AppIcon from "./AppIcon.vue";
const props = defineProps({ slug: String });
const numbers = computed(() =>
  props.slug === "magicsquare"
    ? [8, 1, 6, 3, 5, 7, 4, 9, 2]
    : props.slug === "binary-puzzle"
      ? [
          "0",
          "1",
          "",
          "1",
          "1",
          "",
          "0",
          "",
          "",
          "0",
          "1",
          "0",
          "1",
          "",
          "0",
          "1",
        ]
      : [5, "", 3, 1, "", 2, "", 4, 1, "", 4, "", 3, 4, "", 2],
);
const mines = [
  "",
  "",
  "",
  "",
  "",
  "",
  1,
  1,
  2,
  "",
  "",
  1,
  "⚑",
  2,
  "",
  "",
  1,
  1,
  2,
  "",
  "",
  "",
  "",
  "",
  "",
];
const letters = computed(() =>
  props.slug === "typing-speed"
    ? "THEQUICKBROWNFOXJUMPS".split("")
    : props.slug === "hangman"
      ? "BRAINPLAYSWORDSGAMES".split("")
      : "WORDSBRAINPLAYSGAMES".split(""),
);
</script>
