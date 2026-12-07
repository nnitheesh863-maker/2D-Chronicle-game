import { BOARD_LAYOUT } from "../levels/LevelConfig.js";
import { LevelManager } from "../levels/LevelManager.js";
import { CollisionSystem, pointInCircle } from "../engine/CollisionSystem.js";
import { GravitySystem } from "../engine/GravitySystem.js";
import { ElectricalSystem } from "../engine/ElectricalSystem.js";
import { CommutatorSystem } from "../engine/CommutatorSystem.js";
import { InkSystem } from "../engine/InkSystem.js";
import { ParticleSystem } from "../engine/ParticleSystem.js";
import { AnimationSystem } from "../engine/AnimationSystem.js";
import { GameLoop } from "./GameLoop.js";
import { GAME_STATES, GameState } from "./GameState.js";
import { AssetManager } from "./AssetManager.js";
import { Renderer } from "./Renderer.js";
import { Camera } from "./Camera.js";
import { InputManager } from "./InputManager.js";
import { AudioManager } from "./AudioManager.js";
import { Player } from "../entities/Player.js";
import { hudEvents } from "../ui/hudEvents.js";
import { TutorialGuide } from "../ui/TutorialGuide.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = new GameState();
    this.assetManager = new AssetManager();
    this.renderer = new Renderer(canvas, this.assetManager);
    this.camera = new Camera();
    this.audio = new AudioManager();
    this.input = new InputManager(canvas, BOARD_LAYOUT.logicalWidth, BOARD_LAYOUT.logicalHeight);

    this.levelManager = new LevelManager();
    this.collision = new CollisionSystem(BOARD_LAYOUT.cols, BOARD_LAYOUT.rows);
    this.gravity = new GravitySystem(5);
    this.electrical = new ElectricalSystem();
    this.commutator = new CommutatorSystem();
    this.ink = new InkSystem(BOARD_LAYOUT);
    this.particles = new ParticleSystem();
    this.animations = new AnimationSystem();
    this.tutorialGuide = new TutorialGuide();

    this.board = null;
    this.player = null;
    this.electricalState = null;
    this.currentLevel = 1;
    this.elapsedMs = 0;
    this.finaleTimer = 0;
    this.finaleDuration = 1.8;
    this.finishingLevel5 = false;
    this.purifyCooldown = 0;
    this.lastStatusSnapshot = "";

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render(),
    );

    this._bindInputs();
    this._bindVisibility();

    const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (reducedMotionQuery) {
      this.animations.setReducedMotion(reducedMotionQuery.matches);
      reducedMotionQuery.addEventListener("change", (e) => {
        this.animations.setReducedMotion(e.matches);
      });
    }
  }

  _bindInputs() {
    this.input.onTap((x, y) => {
      this.audio.unlock();
      if (this.state.current !== GAME_STATES.PLAYING || !this.board || this.finishingLevel5) {
        return;
      }

      // Check if player tapped an Ink Wraith directly to banish with spark pulse
      for (const wraith of this.board.inkHazards) {
        if (
          wraith.state !== "DISPERSED" &&
          pointInCircle(x, y, wraith.x, wraith.y, 28) &&
          this.purifyCooldown <= 0
        ) {
          wraith.enterDispersed(4.0);
          this.purifyCooldown = 1.4;
          this.player?.moveTo(wraith.x, wraith.y + 18);
          this.player?.triggerStrike();
          this.particles.emitBurst(wraith.x, wraith.y, 14, "#55DDE0", 95, "spark");
          this.animations.addPulse(wraith.x, wraith.y, 44, "#55DDE0", 0.35);
          this.audio.playPurify();
          hudEvents.emit("hud:feedback", {
            text: "Ink Wraith banished!",
            tone: "positive",
          });
          return;
        }
      }

      // Check Brush Contacts
      for (const contact of this.board.contacts) {
        if (pointInCircle(x, y, contact.centerX, contact.centerY, contact.radius + 8)) {
          this._handleContactTap(contact);
          return;
        }
      }
    });

    this.input.onKey((e) => {
      this.audio.unlock();
      if (e.key === "Escape") {
        if (this.state.current === GAME_STATES.PLAYING) {
          this.pause();
        } else if (this.state.current === GAME_STATES.PAUSED) {
          this.resume();
        }
        return;
      }

      if (this.state.current !== GAME_STATES.PLAYING || !this.board || this.finishingLevel5) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        this.flipSelectedContact();
      } else if (e.key === "r" || e.key === "R") {
        this.startLevel(this.currentLevel);
      } else if (
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp"
      ) {
        e.preventDefault();
        this._cycleContactSelection(e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1);
      }
    });
  }

  _bindVisibility() {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.state.current === GAME_STATES.PLAYING) {
        this.pause();
      }
    });
  }

  _cycleContactSelection(dir) {
    if (!this.board?.contacts?.length) return;
    const contacts = this.board.contacts;
    const currentIdx = contacts.findIndex((c) => c.id === this.commutator.selectedId);
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + dir + contacts.length) % contacts.length;
    this._selectContact(contacts[nextIdx]);
  }

  _selectContact(contact) {
    for (const c of this.board.contacts) {
      c.selected = c.id === contact.id;
    }
    this.commutator.selectContact(contact);
    this.player?.moveTo(contact.centerX - 18, contact.centerY + 20);
    this.audio.playSelect();
    hudEvents.emit("hud:selection", {
      contactId: contact.id,
      orientation: contact.orientation,
      contaminated: contact.contaminated,
      locked: contact.locked,
    });
  }

  _handleContactTap(contact) {
    if (contact.contaminated) {
      contact.purify();
      this.player?.moveTo(contact.centerX - 18, contact.centerY + 20);
      this.player?.triggerStrike();
      this.particles.emitBurst(contact.centerX, contact.centerY, 16, "#55DDE0", 100, "spark");
      this.animations.addPulse(contact.centerX, contact.centerY, 52, "#55DDE0", 0.4);
      this.audio.playPurify();
      this._commitSuccessfulAction();
      hudEvents.emit("hud:feedback", {
        text: "Contact purified — current restored!",
        tone: "positive",
      });
      return;
    }

    if (this.commutator.selectedId !== contact.id) {
      this._selectContact(contact);
      return;
    }

    this.flipSelectedContact();
  }

  flipSelectedContact() {
    if (!this.board || this.state.current !== GAME_STATES.PLAYING || this.finishingLevel5) {
      return false;
    }
    const selected = this.commutator.getSelected(this.board.contacts);
    if (!selected) {
      if (this.board.contacts.length > 0) {
        this._selectContact(this.board.contacts[0]);
      }
      return false;
    }

    const result = this.commutator.flipContact(
      selected,
      this.board.contacts,
      this.board.rotors,
    );

    if (!result.flipped) {
      this.audio.playInvalid();
      this.animations.triggerShake(2.5);
      hudEvents.emit("hud:feedback", { text: result.reason, tone: "warn" });
      return false;
    }

    this.player?.moveTo(selected.centerX - 18, selected.centerY + 20);
    this.player?.triggerStrike();
    this.particles.emitBurst(selected.centerX, selected.centerY, 10, "#FFF4D6", 70, "spark");
    this.animations.addPulse(selected.centerX, selected.centerY, 40, "#C69A45", 0.32);
    this.audio.playFlip();

    this._commitSuccessfulAction();

    hudEvents.emit("hud:action_synced", {
      level: this.currentLevel,
      contactId: selected.id,
      orientation: selected.orientation,
    });
    return true;
  }

  _commitSuccessfulAction() {
    const shifted = this.gravity.recordSuccessfulAction();
    if (shifted) {
      this.gravity.settleBlocks(
        this.board.gravityBlocks,
        this.collision,
        this.board.railSet,
      );
      this.camera.triggerGravityTilt();
      this.animations.triggerShake(4.2);
      this.audio.playGravityShift();
      hudEvents.emit("hud:feedback", {
        text: `Gravity rotated 90° clockwise → ${this.gravity.currentDirection}`,
        tone: "gravity",
      });
    }

    const prevPowered = this.electricalState?.poweredCount ?? 0;
    this.electricalState = this.electrical.evaluate(this.board);
    if (this.electricalState.poweredCount > prevPowered) {
      this.audio.playCircuitHum();
    }
    this._emitHudState(true);
  }

  start() {
    this.loop.start();
    this.state.transition(GAME_STATES.MAIN_MENU);
  }

  startLevel(levelNumber, { guided = levelNumber === 1 } = {}) {
    this.currentLevel = levelNumber;
    if (guided && levelNumber === 1) {
      this.tutorialGuide.enable();
    } else {
      this.tutorialGuide.disable();
    }
    this.board = this.levelManager.buildBoard(levelNumber, BOARD_LAYOUT);
    this.collision.setGrid(this.board.walls);
    this.gravity.reset(this.board.config.initialGravityIndex || 0);
    this.gravity.settleBlocks(this.board.gravityBlocks, this.collision, this.board.railSet);
    this.commutator.reset();
    this.ink.reset(this.board.config, this.board.inkHazards);
    this.particles.reset();
    this.animations.reset();

    this.elapsedMs = 0;
    this.finaleTimer = 0;
    this.finishingLevel5 = false;
    this.purifyCooldown = 0;

    if (this.board.contacts.length > 0) {
      this._selectContact(this.board.contacts[0]);
      this.player = new Player(
        this.board.contacts[0].centerX - 18,
        this.board.contacts[0].centerY + 20,
      );
    } else {
      this.player = new Player(270, 500);
    }

    this.electricalState = this.electrical.evaluate(this.board);
    this.state.transition(GAME_STATES.PLAYING);
    this._emitHudState(true);
  }

  pause() {
    if (this.state.current === GAME_STATES.PLAYING) {
      this.state.transition(GAME_STATES.PAUSED);
    }
  }

  resume() {
    if (this.state.current === GAME_STATES.PAUSED) {
      this.state.transition(GAME_STATES.PLAYING);
    }
  }

  update(dt) {
    this.animations.update(dt);
    this.camera.update(dt, this.animations);

    if (this.state.current !== GAME_STATES.PLAYING || !this.board) {
      return;
    }

    // Brief hit-stop freeze on dramatic moments
    if (this.animations.hitStopTimer > 0) {
      return;
    }

    if (this.finishingLevel5) {
      this.finaleTimer += dt;
      this.particles.emitBurst(270, 410, 4, "#FFF4D6", 130, "gold");
      this.particles.update(dt);
      if (this.finaleTimer >= this.finaleDuration) {
        this.finishingLevel5 = false;
        this._completeLevel(true);
      }
      return;
    }

    this.elapsedMs += dt * 1000;
    if (this.purifyCooldown > 0) {
      this.purifyCooldown = Math.max(0, this.purifyCooldown - dt);
    }

    this.gravity.update(dt);
    for (const gear of this.board.gears) {
      gear.update(dt, (this.electricalState?.poweredCount ?? 0) > 1);
    }
    for (const track of this.board.tracks) {
      track.update(dt);
    }
    for (const contact of this.board.contacts) {
      contact.update(dt);
    }
    for (const block of this.board.gravityBlocks) {
      block.update(dt);
    }
    for (const rotor of this.board.rotors) {
      rotor.update(dt);
    }
    this.player?.update(dt);

    // Re-evaluate electrical flow as rotors charge (sequential seal locks depend on rotor charge)
    this.electricalState = this.electrical.evaluate(this.board);

    let sealActivatedNow = false;
    for (const seal of this.board.seals) {
      if (seal.update(dt, this.board.rotors)) {
        sealActivatedNow = true;
        this.particles.emitBurst(seal.centerX, seal.centerY, 24, "#FFF4D6", 125, "gold");
        this.animations.addPulse(seal.centerX, seal.centerY, 85, "#C69A45", 0.6);
        this.animations.triggerHitStop(0.045);
        this.audio.playSealActivate();
      }
    }

    this.ink.update(dt, this.board, this.particles, this.audio);
    this.tutorialGuide.update(dt);
    this.particles.emitAmbientDust(BOARD_LAYOUT, dt);
    this.particles.update(dt, this.gravity.vector);

    if (sealActivatedNow) {
      this._emitHudState(true);
    } else {
      this._emitHudState(false);
    }

    // Check Victory
    const allSealsActivated =
      this.board.seals.length > 0 && this.board.seals.every((s) => s.activated);

    if (allSealsActivated) {
      if (this.currentLevel === 5) {
        this.finishingLevel5 = true;
        this.finaleTimer = 0;
        this.audio.playVictory();
      } else {
        this.audio.playVictory();
        this._completeLevel(false);
      }
      return;
    }

    // Check Failure (Ink corruption reaches 100%)
    if (this.ink.corruption >= 100) {
      this.audio.playGameOver();
      this.state.transition(GAME_STATES.GAME_OVER);
      hudEvents.emit("game:over", {
        level: this.currentLevel,
        durationMs: Math.round(this.elapsedMs),
        actionsUsed: this.gravity.successfulActions,
      });
    }
  }

  _completeLevel(isFinal) {
    const nextState = isFinal ? GAME_STATES.FINAL_VICTORY : GAME_STATES.LEVEL_COMPLETED;
    this.state.transition(nextState);
    hudEvents.emit("game:victory", {
      level: this.currentLevel,
      isFinal,
      durationMs: Math.round(this.elapsedMs),
      actionsUsed: Math.max(1, this.gravity.successfulActions),
      inkDamage: Math.round(this.ink.corruption),
      gravityShifts: this.gravity.shiftCount,
      difficulty: this.board.config.difficulty,
    });
  }

  _emitHudState(force = false) {
    if (!this.board) return;
    const syncedRotors = this.board.rotors.filter((r) => r.isSynchronized).length;
    const activatedSeals = this.board.seals.filter((s) => s.activated).length;
    const inkRounded = Math.round(this.ink.corruption);
    const secs = Math.floor(this.elapsedMs / 1000);

    const snapshot = `${this.currentLevel}|${this.gravity.currentDirection}|${this.gravity.actionsRemaining}|${syncedRotors}/${this.board.rotors.length}|${activatedSeals}/${this.board.seals.length}|${inkRounded}|${secs}`;
    if (!force && snapshot === this.lastStatusSnapshot) return;
    this.lastStatusSnapshot = snapshot;

    hudEvents.emit("hud:state", {
      level: this.currentLevel,
      title: this.board.config.title,
      difficulty: this.board.config.difficulty,
      objective: this.board.config.objective,
      tutorialHint: this.board.config.tutorialHint,
      gravityDirection: this.gravity.currentDirection,
      actionsRemaining: this.gravity.actionsRemaining,
      totalActions: this.gravity.successfulActions,
      syncedRotors,
      totalRotors: this.board.rotors.length,
      activatedSeals,
      totalSeals: this.board.seals.length,
      inkPercent: inkRounded,
      elapsedSeconds: secs,
      energizedNodes: this.electricalState?.poweredCount ?? 0,
    });
  }

  render() {
    const finaleProgress = this.finishingLevel5
      ? Math.min(1, this.finaleTimer / this.finaleDuration)
      : 0;
    this.renderer.render({
      board: this.board,
      player: this.player,
      gravitySystem: this.gravity,
      electricalState: this.electricalState,
      inkSystem: this.ink,
      particleSystem: this.particles,
      animSystem: this.animations,
      camera: this.camera,
      tutorialGuide: this.tutorialGuide,
      selectedContactId: this.commutator.selectedId,
      finaleProgress,
    });
  }
}
