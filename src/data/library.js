import { games } from "./games.js";

// Browsing labels describe the kind of play, independently of SEO categories.
const groups = {
  Logic: [
    "nonogram",
    "2048",
    "sudoku",
    "minesweeper",
    "sliding-puzzle",
    "latin-square",
    "magicsquare",
    "n-queens",
    "knights-tour",
    "lights-out",
    "mastermind",
    "bulls-and-cows",
    "set-game",
    "tangram",
    "binary-puzzle",
    "sokoban",
    "maze",
  ],
  Strategy: ["reversi", "tic-tac-toe", "connect4", "nim", "dots-and-boxes", "hex"],
  Words: ["word-search", "hangman", "typing-speed"],
  Memory: ["memory-match", "simon-says"],
  "Quick play": ["reaction-time", "whack-a-mole"],
};
const copy = {
  nonogram: ["A picture in every clue.", "Picture logic"],
  reversi: ["Turn the board in your favor.", "Play against AI"],
  "2048": ["Slide. Merge. Make room for more.", "Number puzzle"],
  sudoku: ["Every number has its place.", "Number logic"],
  minesweeper: ["A little deduction. A lot of suspense.", "Deduction"],
  "word-search": ["Hidden words. Happy discoveries.", "Word puzzle"],
  connect4: ["Four in a row. One move ahead.", "Play against AI"],
  "memory-match": ["Meet your match. Then find its twin.", "Memory"],
  maze: ["Find your own way through.", "Navigation"],
  "sliding-puzzle": [
    "One empty space. So many possibilities.",
    "Number puzzle",
  ],
  "tic-tac-toe": ["The classic battle of Xs and Os.", "Play against AI"],
  "latin-square": ["One of each, in every row and column.", "Number logic"],
  magicsquare: ["Make every direction add up.", "Math puzzle"],
  "n-queens": ["A royal challenge of careful placement.", "Chess puzzle"],
  "knights-tour": ["One knight. Every square. No repeats.", "Chess puzzle"],
  "typing-speed": ["Put your fingers through their paces.", "60-second test"],
  hangman: ["A mystery word, one letter at a time.", "Word puzzle"],
  "lights-out": ["A simple switch with a clever twist.", "Logic puzzle"],
  "simon-says": ["Watch. Remember. Repeat.", "Memory"],
  "reaction-time": ["How quick is your click?", "Reflex test"],
  "whack-a-mole": ["A 30-second game of hide and seek.", "Arcade"],
  mastermind: ["Think in colors. Crack the code.", "Code breaking"],
  "bulls-and-cows": ["The right digits in the right places.", "Deduction"],
  nim: ["Make your last move the right one.", "Play against AI"],
  "dots-and-boxes": ["Connect the dots. Claim the squares.", "Play against AI"],
  hex: ["Build a path before your opponent.", "Play against AI"],
  "set-game": ["Three cards. One perfect pattern.", "Pattern puzzle"],
  tangram: ["Seven pieces. A world of shapes.", "Shape puzzle"],
  "binary-puzzle": ["Two digits. Plenty to think about.", "Number logic"],
  sokoban: ["Think before you push.", "Box puzzle"],
};
const order = [
  "sudoku",
  "minesweeper",
  "word-search",
  "connect4",
  "memory-match",
  "maze",
  "sliding-puzzle",
  "tic-tac-toe",
];
export const libraryGames = [...games]
  .sort((a, b) => {
    const rank = (slug) =>
      order.includes(slug)
        ? order.indexOf(slug)
        : order.length + games.findIndex((g) => g.slug === slug);
    return rank(a.slug) - rank(b.slug);
  })
  .map((game, index) => ({
    ...game,
    index,
    group: Object.keys(groups).find((key) => groups[key].includes(game.slug)),
    teaser: copy[game.slug][0],
    detail: copy[game.slug][1],
  }));
export const categories = ["All games", ...Object.keys(groups)];
