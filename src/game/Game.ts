import type { Scene } from "@babylonjs/core/scene";
import { RatGear } from "../scene/ratGear";
import { RatTails } from "../scene/ratTails";
import { Party } from "../scene/party";
import { PlayerView } from "../systems/PlayerView";
import { type Feat, RatSystem } from "../systems/RatSystem";
import { TOTAL_WAVES, WaveSystem } from "../systems/WaveSystem";
import { WeaponSystem } from "../systems/WeaponSystem";
import { WeaponView } from "../systems/WeaponView";
import { HitEffects } from "../systems/HitEffects";
import { AudioSystem } from "../systems/AudioSystem";
import { DAMAGE_SOUND, GAME_OVER_SOUND, MUSIC } from "../data/audio";
import type { JobDef } from "../data/jobs";
import { PERKS, type PerkId } from "../data/perks";
import { THEME_WAVES, type ThemeDef, type ThemeId } from "../data/themes";
import type { BossType, RatType } from "../data/rats";
import { PERK_CHOICES, PERK_EVERY } from "../data/waves";
import type { Lab } from "../dev/Lab";
import { Progress } from "../save/progress";
import { Armory } from "./Armory";
import { Run } from "./Run";
import { BossIntro } from "../ui/bossIntro";
import { Hud } from "../ui/hud";
import { Threats } from "../ui/threats";
import { endScreen, menuScreen, pauseScreen, perkScreen, themeScreen } from "../ui/screens";
import { loadSettings, SettingsPanel } from "../ui/settings";

const DAMAGE_FLASH_OPACITY = 0.6;
const DAMAGE_FLASH_FADE = 2; // opacidad por segundo
// Al morir o limpiar la oleada el jugador suele seguir clickeando: los botones esperan un poco
// para que ese click no elija algo sin querer.
const BUTTONS_DELAY = 800; // ms
const BLAST_SOUND_GAP = 60; // ms: una cadena de explosiones no suena toda junta
const MENU_TURN = 0.07; // radianes por segundo que gira la cámara en el menú

// "menu" es la pantalla inicial. Sin mouse capturado no corre la simulación ("paused").
// "choice": cada PERK_EVERY oleadas, simulación congelada y mouse libre para elegir.
// "intro": presentación de una jefa, simulación congelada con el mouse todavía capturado.
// "armory": elegir equipo con la Rata Rambo, desde el menú o el fin de partida.
// "gameOver" cubre el fin de la partida, tanto si moriste como si ganaste.
type State = "menu" | "armory" | "paused" | "playing" | "intro" | "choice" | "gameOver";

export interface GameUI {
  overlay: HTMLElement;
  damage: HTMLElement;
  hitmarker: HTMLElement;
  hud: HTMLElement;
  settings: HTMLElement;
  threats: HTMLElement;
}

/** Dueño de los sistemas y de la máquina de estados. */
export class Game {
  lab?: Lab; // sala de pruebas; no existe en el juego normal
  private state: State = "menu";
  private progress: Progress;
  private run: Run;
  private nextBoss: BossType | null = null; // jefa de esta oleada que falta presentar
  private intro: BossIntro | null = null;
  private jobDone = false; // el encargo activo, en esta partida
  private damageFlash = 0;
  private nextBlastSound = 0;

  private player: PlayerView;
  private rats: RatSystem;
  private waves: WaveSystem;
  private weapons: WeaponSystem;
  private weaponView: WeaponView;
  private threats: Threats;
  private effects: HitEffects;
  private audio = new AudioSystem();
  private hud: Hud;
  private armory: Armory;
  private tails: RatTails; // las del Rey Rata
  private gear: RatGear; // lo que llevan puesto las ratas
  private party: Party; // las ratas que bailan en el menú
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private scene: Scene, canvas: HTMLCanvasElement, private ui: GameUI, testing = false) {
    this.progress = new Progress(!testing);
    this.run = this.newRun();
    this.hud = new Hud(ui.hud);
    this.player = new PlayerView(scene, canvas, (locked) => this.onLockChange(locked));
    const settings = loadSettings();
    this.player.sensitivity = settings.sensitivity;
    this.audio.setVolume(settings.volume);
    void this.audio.loadMusic(MUSIC.url, MUSIC.cues);
    void this.audio.loadDamageSound(DAMAGE_SOUND);
    void this.audio.loadGameOverSound(GAME_OVER_SOUND);
    new SettingsPanel(ui.settings, settings, (s) => {
      this.player.sensitivity = s.sensitivity;
      this.audio.setVolume(s.volume);
    });
    this.rats = new RatSystem(
      scene,
      this.player,
      (type, feat) => this.onRatKilled(type, feat),
      (cue) => {
        this.audio.ratCue(cue);
        if (cue === "scratch") this.hud.notice("Se corta la música...");
        if (cue === "silence") this.hud.notice("¡No dispares!");
        if (cue === "alone") this.hud.notice("¡Se quedó sin conga! Dale");
        if (cue === "music" || cue === "covered") this.hud.notice("");
      },
    );
    this.waves = new WaveSystem(
      this.rats,
      (wave, notice, boss) => {
        this.nextBoss = boss ?? null;
        if (boss) return; // el cartel sale después de la presentación
        const gift = wave === 1 && this.run.perks.active[0]; // el que trae el Cocinero
        this.hud.showWaveBanner(wave, gift ? `Trajiste: ${PERKS[gift.id].name}` : notice);
      },
      () => this.onWaveCleared(),
      () => this.endGame(true),
    );
    this.effects = new HitEffects(scene, ui.hitmarker);
    ui.overlay.addEventListener("click", (e) => this.onOverlayClick(e));
    window.addEventListener("keydown", (e) => this.onKey(e));
    window.addEventListener("mousedown", () => this.intro?.skip());
    ui.overlay.addEventListener("focusin", () => this.audio.menuMove());
    // El mouse y las flechas mueven la misma selección: nunca hay dos opciones marcadas.
    ui.overlay.addEventListener("mouseover", (e) => (e.target as HTMLElement).closest("button")?.focus());
    // El panel de opciones es una sub-pantalla de menú y pausa, con su botón para volver.
    ui.settings.insertAdjacentHTML("beforeend", `<div class="menu"><button data-action="back">Volver</button></div>`);
    ui.settings.querySelector("button")?.addEventListener("click", () => {
      this.showOptions(false);
      this.ui.overlay.querySelector<HTMLElement>('[data-action="options"]')?.focus();
    });
    this.threats = new Threats(ui.threats, this.player, this.rats, (pan, behind) => this.audio.footsteps(pan, behind));
    this.weaponView = new WeaponView(scene, this.player);
    this.weapons = new WeaponSystem(
      scene,
      this.player,
      this.rats,
      this.run.weapon,
      canvas,
      () => this.weaponView.muzzle(),
      () => {
        this.audio.shoot(this.weapons.weapon.projectile);
        this.weaponView.kick();
      },
      (point, killed, critical) => {
        const { projectile } = this.weapons.weapon;
        this.effects.hit(point, killed, projectile, critical);
        if (critical) this.audio.critical();
        if (!killed) this.audio.hit(projectile); // si murió, suena el chillido de onRatKilled
      },
      (point, radius) => {
        this.effects.explode(point, radius);
        const now = performance.now();
        if (now < this.nextBlastSound) return;
        this.nextBlastSound = now + BLAST_SOUND_GAP;
        this.audio.explosion();
      },
    );
    this.gear = new RatGear(scene);
    this.tails = new RatTails(scene);
    this.party = new Party(scene);
    this.armory = new Armory(scene.getEngine(), this.player, this.progress, this.audio, ui.overlay, (kind, html) => this.showOverlay(kind, html));
    this.showMenu();
  }

  /** Lo que hay que dibujar: la alacena o el cuartito de la armería. */
  get currentScene(): Scene {
    return this.armory.inside ? this.armory.scene : this.scene;
  }

  /** Si la DJ cortó la música: el escenario apaga los focos. */
  get silent(): boolean {
    return this.rats.silent;
  }

  update(dt: number): void {
    this.damageFlash = Math.max(0, this.damageFlash - DAMAGE_FLASH_FADE * dt);
    this.ui.damage.style.opacity = String(this.damageFlash);
    if (this.state === "menu") {
      const { rotation } = this.player.camera;
      rotation.x *= Math.exp(-3 * dt); // si venías mirando para arriba, vuelve al frente
      if (!this.calm) rotation.y += MENU_TURN * dt;
    }
    if (this.state === "armory") this.armory.update(dt);
    this.party.setVisible(this.state === "menu" || this.armory.flying);
    this.party.update(dt, this.armory.flying);
    if (this.state === "intro" && this.intro?.update(dt)) this.endIntro();
    if (this.state !== "playing") return;
    if (this.nextBoss) return this.startIntro(this.nextBoss);

    if (this.lab) dt = this.lab.tick(dt);
    this.run.survived += dt;
    this.weapons.weapon = this.run.weapon; // Último Tema cambia la cadencia según la vida
    if (this.waves.wave > 0) this.waves.update(dt); // 0: la sala libre de las pruebas
    const damage = this.rats.update(dt);
    this.weapons.update(dt);
    this.gear.update(this.rats.rats);
    this.tails.update(this.rats.rats);
    this.weaponView.update(dt);
    this.threats.update(dt);
    this.effects.update(dt);

    if (damage > 0) {
      const shove = this.run.hurt(damage);
      if (shove && this.rats.shove(shove.radius, shove.distance)) this.run.shoved(shove);
      this.damageFlash = DAMAGE_FLASH_OPACITY;
      this.hud.hurt();
      this.audio.damage();
      if (this.run.health <= 0) this.endGame(false);
    }
    this.checkJob();
    const { job } = this.progress;
    this.hud.update({
      health: this.run.health,
      maxHealth: this.run.maxHealth,
      wave: this.waves.wave,
      totalWaves: TOTAL_WAVES,
      money: this.run.money,
      passive: this.run.passive,
      job: job ? (this.jobDone ? "¡Encargo cumplido!" : job.short(this.run)) : "",
      jobDone: this.jobDone,
    });
  }

  private checkJob(): void {
    if (this.jobDone || !this.progress.job?.done(this.run)) return;
    this.jobDone = true;
    this.audio.buy(); // la caja registradora de la armería
  }

  /** Guarda lo ganado en la partida. Devuelve el encargo, si se cumplió. */
  private collect(): JobDef | null {
    this.progress.earn(this.run.money);
    if (!this.jobDone) return null;
    this.jobDone = false;
    const { job } = this.progress;
    this.progress.completeJob();
    return job;
  }

  private newRun(): Run {
    const run = new Run(this.progress.weapon, this.progress.character, this.lab ? [] : this.progress.lockedPerks);
    return this.lab?.prepare(run) ?? run;
  }

  private onRatKilled(type: RatType, feat?: Feat): void {
    const before = this.run.health;
    if (this.run.ratKilled(type, feat)) this.rats.freeze(this.run.perks.total("freezeTime"));
    if (this.run.health > before) {
      this.hud.heal();
      this.audio.heal();
    }
    this.audio.squeak(type.size);
  }

  /** En el apagón, el escenario queda a oscuras con una linterna. */
  get blackout(): boolean {
    return this.rats.dark;
  }

  private onWaveCleared(): void {
    const { health } = this.run;
    this.run.waveCleared(this.waves.wave);
    this.checkJob(); // ahora: las tarjetas que siguen detienen la partida
    if (this.run.health > health) {
      this.hud.heal();
      this.audio.heal();
    }
    if (this.waves.wave % PERK_EVERY === 0) this.offerPerks();
    else if (THEME_WAVES.includes(this.waves.wave + 1)) this.offerThemes();
    else this.waves.next();
  }

  /** Oleada limpia: congela la partida y muestra las tarjetas. */
  private offerPerks(): void {
    this.showChoice(perkScreen(this.run.perks.roll(PERK_CHOICES, this.run.weapon), this.waves.wave));
  }

  private offerThemes(): void {
    this.showChoice(themeScreen(this.run.rollThemes(), this.waves.wave + 1));
  }

  private showChoice(html: string): void {
    this.state = "choice"; // antes de soltar el mouse, para que onLockChange no lo tome como pausa
    document.exitPointerLock();
    this.showOverlay("perks", html);
    this.enableButtonsSoon();
  }

  private choosePerk(id: PerkId): void {
    this.run.takePerk(id);
    this.weapons.weapon = this.run.weapon;
    this.nextWave();
  }

  /** Cierra las tarjetas y sigue con la próxima oleada. */
  private nextWave(theme?: ThemeDef): void {
    // Queda en pausa hasta recapturar el mouse; si el navegador lo rechaza, se ve la pantalla de pausa.
    this.state = "paused";
    this.ui.overlay.querySelectorAll("button").forEach((b) => (b.disabled = true));
    this.waves.next(theme);
    this.player.lock(() => this.showPause());
  }

  /** Habilita los botones del overlay después de una espera corta. */
  private enableButtonsSoon(): void {
    const buttons = this.ui.overlay.querySelectorAll("button");
    setTimeout(() => {
      buttons.forEach((b) => (b.disabled = false));
      buttons[0].focus(); // Enter también sirve
    }, BUTTONS_DELAY);
  }

  private onLockChange(locked: boolean): void {
    if (!locked) this.weapons.releaseTrigger();
    if (locked) {
      this.ui.hud.classList.remove("hidden"); // antes de arrancar: el cartel de la oleada 1 se anima dentro de él
      // Desde la pausa la partida sigue; desde cualquier otra pantalla arranca una nueva.
      if (this.state !== "paused") this.startRun();
      this.state = "playing";
      this.audio.resume();
      this.audio.unmask(this.rats.musicOff);
      this.hideOverlay();
    } else if (this.state === "playing" || this.state === "intro") {
      if (this.state === "intro") this.endIntro(); // con Esc también se saltea
      this.state = "paused";
      if (this.lab) this.lab.open();
      else this.showPause();
    }
  }

  /** Congela la partida y presenta a la jefa. No suelta el mouse: después se sigue jugando sin clickear nada. */
  private startIntro(boss: BossType): void {
    this.nextBoss = null;
    this.state = "intro";
    this.player.still = true;
    this.showOverlay("boss", "");
    this.intro = new BossIntro(this.ui.overlay, boss, this.run.characterId, this.calm);
    this.audio.bossIntro();
    if (boss.silences) {
      // la DJ se presenta cortando la música
      this.audio.ratCue("scratch");
      this.audio.ratCue("silence");
    }
  }

  private endIntro(): void {
    this.intro = null;
    this.state = "playing";
    this.player.still = false;
    this.weapons.dropQueuedShot(); // el click que salteó la presentación no dispara
    this.audio.unmask(this.rats.musicOff);
    if (this.waves.wave > 0) this.hud.showWaveBanner(this.waves.wave);
    this.ui.hud.classList.remove("hidden");
    this.hideOverlay();
  }

  private hideOverlay(): void {
    this.ui.overlay.classList.add("hidden");
    delete document.body.dataset.screen;
  }

  private endGame(won: boolean): void {
    if (this.state === "gameOver") return;
    this.state = "gameOver";
    this.hud.notice(""); // por si terminó en pleno aviso de la DJ
    document.exitPointerLock();
    if (!won) this.audio.gameOver(); // música ahogada + "trombón triste" con el sonido de game over
    this.run.won = won;
    this.checkJob();
    const job = this.collect();
    this.showOverlay(won ? "victory" : "gameOver", endScreen(won, this.run, this.waves.wave, TOTAL_WAVES, this.progress.cheese, job));
    this.enableButtonsSoon();
  }

  private showPause(): void {
    this.audio.mask();
    this.audio.menuOpen();
    this.showOverlay("pause", pauseScreen(this.run, this.waves.wave, TOTAL_WAVES));
    this.ui.overlay.querySelector("button")?.focus();
  }

  private showMenu(): void {
    this.state = "menu";
    this.showOverlay("menu", menuScreen());
    this.ui.overlay.querySelector("button")?.focus();
  }

  private showArmory(): void {
    const direct = this.state !== "menu"; // el viaje por la ratonera es solo desde el menú
    this.clearRun(); // si viene del fin de partida, no deja ratas de fondo
    this.state = "armory";
    this.audio.resume(); // la música empieza acá, ahogada: la pista está del otro lado de la pared
    this.audio.mask();
    this.armory.enter(direct);
  }

  /** Volver un paso atrás en la armería, o salir al menú. */
  private armoryBack(): void {
    if (!this.armory.back()) return;
    this.armory.leave();
    this.audio.unmask();
    this.showMenu();
  }

  /** Flechas: pasan de un botón a otro. En la armería, izquierda y derecha cambian lo que hay en la lata. */
  private onKey(e: KeyboardEvent): void {
    const { classList } = this.ui.overlay;
    if (classList.contains("hidden") || classList.contains("options-open")) return;
    if (this.state === "intro") return this.intro?.skip();
    if (this.state === "armory") {
      if (!this.armory.inside) return this.armory.skip();
      if (e.key === "Escape") return this.armoryBack();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        return this.armory.turn(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const buttons = [...this.ui.overlay.querySelectorAll<HTMLElement>("button:enabled")];
    const index = buttons.indexOf(document.activeElement as HTMLElement);
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
    e.preventDefault();
  }

  /** Clicks en el overlay: botones de todas las pantallas. */
  private onOverlayClick(e: MouseEvent): void {
    const button = (e.target as HTMLElement).closest("button");
    const action = button?.dataset.action;
    if (this.state === "armory" && !this.armory.inside) return this.armory.skip();
    if (this.ui.overlay.classList.contains("options-open")) return; // se cierra con "Volver"
    // En pausa, un click en cualquier otro lado también sigue la partida.
    if (action === "play" || (!action && this.state === "paused")) {
      this.player.lock(); // al capturarse el mouse, onLockChange arranca la partida
    } else if (action === "perk") {
      this.choosePerk(button!.dataset.perk as PerkId);
    } else if (action === "theme") {
      this.nextWave(this.run.playTheme(button!.dataset.theme as ThemeId));
    } else if (action === "options") {
      this.showOptions(true);
    } else if (action === "armory") {
      this.showArmory();
    } else if (action === "prev" || action === "next") {
      this.armory.turn(action === "next" ? 1 : -1);
    } else if (action === "talk") {
      this.armory.talk();
    } else if (action === "reply") {
      this.armory.reply(button!.dataset.reply as "accept" | "tip" | "next");
    } else if (action === "pick") {
      if (this.armory.confirm()) this.player.lock(); // equipo completo: a la pista
    } else if (action === "back") {
      this.armoryBack();
    } else if (action === "menu") {
      if (this.state === "paused") this.collect(); // abandonar también guarda el queso
      this.clearRun(); // limpia la escena de fondo sin arrancar oleadas
      this.showMenu();
    }
  }

  /** Abre/cierra el panel de opciones; mientras está abierto, el CSS oculta el contenido del overlay. */
  private showOptions(open: boolean): void {
    this.ui.overlay.classList.toggle("options-open", open);
    this.ui.settings.classList.toggle("hidden", !open);
    if (open) this.ui.settings.querySelector("input")?.focus();
  }

  /** Deja la partida en cero: sin ratas, sin proyectiles, sin perks, vida llena. */
  private clearRun(): void {
    this.audio.unmask();
    this.hud.notice("");
    this.run = this.newRun();
    this.nextBoss = null;
    this.jobDone = false;
    this.weapons.weapon = this.run.weapon;
    this.rats.clear();
    this.gear.update([]);
    this.tails.update([]);
    this.waves.clear();
    this.weapons.clear();
  }

  /** Partida nueva desde la oleada 1. Se llama al capturar el mouse, así el cartel se ve. */
  private startRun(): void {
    this.armory.leave();
    this.clearRun();
    this.weaponView.show(this.weapons.weapon);
    if (this.lab) this.lab.start();
    else this.waves.start(this.run.perks);
  }

  private showOverlay(kind: "menu" | "tunnel" | "armory" | "chat" | "lab" | "pause" | "boss" | "perks" | "gameOver" | "victory", html: string): void {
    this.ui.overlay.dataset.kind = kind; // el CSS cambia el estilo según el tipo
    this.ui.overlay.innerHTML = html;
    this.ui.overlay.classList.remove("hidden");
    document.body.dataset.screen = kind; // para lo que está fuera del overlay: el canvas y la mira
    if (kind === "menu" || kind === "tunnel" || kind === "armory" || kind === "chat") this.weaponView.show(null);
    this.ui.hud.classList.add("hidden"); // vuelve al capturar el mouse; las pantallas traen sus propios datos
    this.showOptions(false);
  }
}
