import type { Scene } from "@babylonjs/core/scene";
import { PlayerView } from "../systems/PlayerView";
import { RatSystem } from "../systems/RatSystem";
import { TOTAL_WAVES, WaveSystem } from "../systems/WaveSystem";
import { WeaponSystem } from "../systems/WeaponSystem";
import { WeaponView } from "../systems/WeaponView";
import { HitEffects } from "../systems/HitEffects";
import { AudioSystem } from "../systems/AudioSystem";
import { DAMAGE_SOUND, GAME_OVER_SOUND, MUSIC } from "../data/audio";
import type { CharacterId } from "../data/characters";
import type { PerkId } from "../data/perks";
import type { RatType } from "../data/rats";
import { PERK_CHOICES, PERK_EVERY } from "../data/waves";
import type { WeaponId } from "../data/weapons";
import { Progress } from "../save/progress";
import { Run } from "./Run";
import { Hud } from "../ui/hud";
import { Threats } from "../ui/threats";
import { endScreen, menuScreen, pauseScreen, perkScreen, shopScreen } from "../ui/screens";
import { loadSettings, SettingsPanel } from "../ui/settings";

const DAMAGE_FLASH_OPACITY = 0.6;
const DAMAGE_FLASH_FADE = 2; // opacidad por segundo
// Al morir o limpiar la oleada el jugador suele seguir clickeando: los botones esperan un poco
// para que ese click no elija algo sin querer.
const BUTTONS_DELAY = 800; // ms

// "menu" es la pantalla inicial. Sin mouse capturado no corre la simulación ("paused").
// "perkChoice": cada PERK_EVERY oleadas, simulación congelada y mouse libre para elegir.
// "shop": tienda, se entra desde el menú o el fin de partida.
// "gameOver" cubre el fin de la partida, tanto si moriste como si ganaste.
type State = "menu" | "shop" | "paused" | "playing" | "perkChoice" | "gameOver";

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
  private state: State = "menu";
  private progress = new Progress();
  private run = this.newRun();
  private damageFlash = 0;

  private player: PlayerView;
  private rats: RatSystem;
  private waves: WaveSystem;
  private weapons: WeaponSystem;
  private weaponView: WeaponView;
  private threats: Threats;
  private effects: HitEffects;
  private audio = new AudioSystem();
  private hud: Hud;

  constructor(scene: Scene, canvas: HTMLCanvasElement, private ui: GameUI) {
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
      (type) => this.onRatKilled(type),
      (cue) => {
        this.audio.ratCue(cue);
        if (cue === "scratch") this.hud.notice("Se corta la música...");
        if (cue === "silence") this.hud.notice("¡No dispares!");
        if (cue === "music") this.hud.notice("");
      },
    );
    this.waves = new WaveSystem(
      this.rats,
      (wave, notice) => this.hud.showWaveBanner(wave, notice),
      () => (this.waves.wave % PERK_EVERY === 0 ? this.offerPerks() : this.waves.next()),
      () => this.endGame(true),
    );
    this.effects = new HitEffects(scene, ui.hitmarker);
    ui.overlay.addEventListener("click", (e) => this.onOverlayClick(e));
    ui.overlay.addEventListener("keydown", (e) => this.onOverlayKey(e));
    ui.overlay.addEventListener("focusin", () => this.audio.menuMove());
    // En la pausa el mouse y las flechas mueven la misma selección: nunca hay dos opciones marcadas.
    ui.overlay.addEventListener("mouseover", (e) => {
      if (this.state === "paused") (e.target as HTMLElement).closest("button")?.focus();
    });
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
        this.audio.explosion();
      },
    );
    this.showMenu();
  }

  /** Si la DJ cortó la música: el escenario apaga los focos. */
  get silent(): boolean {
    return this.rats.silent;
  }

  update(dt: number): void {
    this.damageFlash = Math.max(0, this.damageFlash - DAMAGE_FLASH_FADE * dt);
    this.ui.damage.style.opacity = String(this.damageFlash);
    if (this.state !== "playing") return;

    this.run.survived += dt;
    this.waves.update(dt);
    const damage = this.rats.update(dt);
    this.weapons.update(dt);
    this.weaponView.update(dt);
    this.threats.update(dt);
    this.effects.update(dt);

    if (damage > 0) {
      this.run.health -= damage;
      this.damageFlash = DAMAGE_FLASH_OPACITY;
      this.hud.hurt();
      this.audio.damage();
      if (this.run.health <= 0) this.endGame(false);
    }
    this.hud.update({
      health: this.run.health,
      maxHealth: this.run.maxHealth,
      wave: this.waves.wave,
      totalWaves: TOTAL_WAVES,
      money: this.run.money,
    });
  }

  private newRun(): Run {
    return new Run(this.progress.weapon, this.progress.character);
  }

  private onRatKilled(type: RatType): void {
    const before = this.run.health;
    this.run.ratKilled(type);
    if (this.run.health > before) {
      this.hud.heal();
      this.audio.heal();
    }
    this.audio.squeak(type.size);
  }

  /** Oleada limpia: congela la partida y muestra las tarjetas. */
  private offerPerks(): void {
    this.state = "perkChoice"; // antes de soltar el mouse, para que onLockChange no lo tome como pausa
    document.exitPointerLock();
    this.showOverlay("perks", perkScreen(this.run.perks.roll(PERK_CHOICES, this.run.weapon)));
    this.enableButtonsSoon();
  }

  private choosePerk(id: PerkId): void {
    this.run.takePerk(id);
    this.weapons.weapon = this.run.weapon;
    // Queda en pausa hasta recapturar el mouse; si el navegador lo rechaza, se ve la pantalla de pausa.
    this.state = "paused";
    this.ui.overlay.querySelectorAll("button").forEach((b) => (b.disabled = true));
    this.waves.next();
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
      // El HUD se muestra antes de arrancar: el cartel de la oleada 1 se anima dentro de él.
      this.ui.hud.classList.remove("hidden");
      // Desde la pausa la partida sigue; desde cualquier otra pantalla arranca una nueva.
      if (this.state !== "paused") this.startRun();
      this.state = "playing";
      this.audio.resume();
      this.audio.unmask(this.silent);
      this.ui.overlay.classList.add("hidden");
    } else if (this.state === "playing") {
      this.state = "paused";
      this.showPause();
    }
  }

  private endGame(won: boolean): void {
    if (this.state === "gameOver") return;
    this.state = "gameOver";
    this.hud.notice(""); // por si terminó en pleno aviso de la DJ
    document.exitPointerLock();
    if (!won) this.audio.gameOver(); // música ahogada + "trombón triste" con el sonido de game over
    this.progress.earn(this.run.money);
    const seconds = Math.floor(this.run.survived);
    this.showOverlay(
      won ? "victory" : "gameOver",
      endScreen(won, { wave: this.waves.wave, seconds, kills: this.run.kills, money: this.run.money, total: this.progress.cheese }),
    );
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

  private showShop(): void {
    this.state = "shop";
    this.showOverlay("shop", shopScreen(this.progress));
    this.ui.overlay.querySelector<HTMLElement>('[data-action="play"]')?.focus();
  }

  /** Flechas: pasan de un botón a otro. */
  private onOverlayKey(e: KeyboardEvent): void {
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
    if (this.ui.overlay.classList.contains("options-open")) return; // se cierra con "Volver"
    // En pausa, un click en cualquier otro lado también sigue la partida.
    if (action === "play" || (!action && this.state === "paused")) {
      this.player.lock(); // al capturarse el mouse, onLockChange arranca la partida
    } else if (action === "perk") {
      this.choosePerk(button!.dataset.perk as PerkId);
    } else if (action === "options") {
      this.showOptions(true);
    } else if (action === "shop") {
      this.clearRun(); // si viene del fin de partida, no deja ratas de fondo
      this.showShop();
    } else if (action === "weapon" || action === "character") {
      const id = button!.dataset.id!;
      if (action === "weapon") this.progress.pickWeapon(id as WeaponId);
      else this.progress.pickCharacter(id as CharacterId);
      this.showShop();
      this.ui.overlay.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus(); // se redibujó: recupera el foco
    } else if (action === "menu") {
      if (this.state === "paused") this.progress.earn(this.run.money); // abandonar también guarda el queso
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
    this.weapons.weapon = this.run.weapon;
    this.rats.clear();
    this.waves.clear();
    this.weapons.clear();
  }

  /** Partida nueva desde la oleada 1. Se llama al capturar el mouse, así el cartel se ve. */
  private startRun(): void {
    this.clearRun();
    this.weaponView.show(this.weapons.weapon);
    this.waves.start();
  }

  private showOverlay(kind: "menu" | "shop" | "pause" | "perks" | "gameOver" | "victory", html: string): void {
    this.ui.overlay.dataset.kind = kind; // el CSS cambia el estilo según el tipo
    this.ui.overlay.innerHTML = html;
    this.ui.overlay.classList.remove("hidden");
    if (kind === "menu" || kind === "shop") this.weaponView.show(null);
    // En el menú y la tienda no hay partida (el HUD mostraría valores viejos), y la pausa ya trae sus datos.
    this.ui.hud.classList.toggle("hidden", kind === "menu" || kind === "shop" || kind === "pause");
    this.showOptions(false);
  }
}
