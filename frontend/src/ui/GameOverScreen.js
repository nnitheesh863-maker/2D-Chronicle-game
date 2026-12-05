export class GameOverScreen {
  constructor({ onRetry, onLevels, onMenu }) {
    this.el = document.getElementById("screen-gameover");
    document.getElementById("btn-go-retry").addEventListener("click", onRetry);
    document.getElementById("btn-go-levels").addEventListener("click", onLevels);
    document.getElementById("btn-go-menu").addEventListener("click", onMenu);
  }
}
