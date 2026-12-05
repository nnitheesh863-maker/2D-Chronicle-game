export class PauseMenu {
  constructor({ onResume, onRestart, onSettings, onMenu }) {
    this.el = document.getElementById("screen-pause");
    document.getElementById("btn-pause-resume").addEventListener("click", onResume);
    document.getElementById("btn-pause-restart").addEventListener("click", onRestart);
    document.getElementById("btn-pause-settings").addEventListener("click", onSettings);
    document.getElementById("btn-pause-menu").addEventListener("click", onMenu);
  }
}
