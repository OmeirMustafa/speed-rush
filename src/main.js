import { Game } from './Game.js';

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  // We expose it for debugging
  window.game = game;
});
