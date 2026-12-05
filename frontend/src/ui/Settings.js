export class Settings {
  constructor(game, progressService) {
    this.el = document.getElementById("screen-settings");
    this.masterInput = document.getElementById("vol-master");
    this.musicInput = document.getElementById("vol-music");
    this.sfxInput = document.getElementById("vol-sfx");
    this.reducedInput = document.getElementById("opt-reduced-motion");

    const saved = progressService.progress.settings || {};
    this.masterInput.value = String(Math.round((saved.masterVolume ?? 0.8) * 100));
    this.musicInput.value = String(Math.round((saved.musicVolume ?? 0.45) * 100));
    this.sfxInput.value = String(Math.round((saved.sfxVolume ?? 0.75) * 100));
    this.reducedInput.checked = Boolean(game.animations.reducedMotion);

    const syncAudio = () => {
      const master = Number(this.masterInput.value) / 100;
      const music = Number(this.musicInput.value) / 100;
      const sfx = Number(this.sfxInput.value) / 100;
      game.audio.setVolumes({ master, music, sfx });
      progressService.updateSettings({
        masterVolume: master,
        musicVolume: music,
        sfxVolume: sfx,
      });
    };

    this.masterInput.addEventListener("input", syncAudio);
    this.musicInput.addEventListener("input", syncAudio);
    this.sfxInput.addEventListener("input", syncAudio);
    this.reducedInput.addEventListener("change", () => {
      game.animations.setReducedMotion(this.reducedInput.checked);
    });
  }
}
