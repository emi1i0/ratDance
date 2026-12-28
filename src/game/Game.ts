import type { Scene } from "@babylonjs/core/scene";
import { PerkSystem } from "../systems/PerkSystem";
import { PlayerView } from "../systems/PlayerView";
import { RatSystem } from "../systems/RatSystem";
import { TOTAL_WAVES, WaveSystem } from "../systems/WaveSystem";
import { WeaponSystem } from "../systems/WeaponSystem";
import { WeaponView } from "../systems/WeaponView";
import { HitEffects } from "../systems/HitEffects";
import { AudioSystem } from "../systems/AudioSystem";
import { DAMAGE_SOUND, GAME_OVER_SOUND, MUSIC } from "../data/audio";
import { CHARACTERS, type CharacterId } from "../data/characters";
import type { PerkId } from "../data/perks";
import type { RatType } from "../data/rats";
import { PERK_EVERY } from "../data/waves";
import { WEAPONS, type WeaponDef, type WeaponId } from "../data/weapons";
import { Progress } from "../save/progress";
import { Hud } from "../ui/hud";
import { Threats } from "../ui/threats";
import { endScreen, menuScreen, pauseScreen, perkScreen, shopScreen } from "../ui/screens";
import { loadSettings, SettingsPanel } from "../ui/settings";

const DAMAGE_FLASH_OPACITY = 0.6;
const DAMAGE_FLASH_FADE = 2; // opacidad por segundo
// Al morir o limpiar la oleada el jugador suele seguir clickeando: los botones esperan un poco
// para que ese click no elija algo sin querer.
const BUTTONS_DELAY = 800; // ms
const PERK_CHOICES = 3;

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
  private health = CHARACTERS[this.progress.character].maxHealth;
  private survived = 0; // segundos
  private kills = 0;
  private money = 0; // queso ganado en esta partida
  private damageFlash = 0;

  private player: PlayerView;
  private rats: RatSystem;
  private waves: WaveSystem;
  private weapons: WeaponSystem;
  private weaponView: WeaponView;
  private threats: Threats;
  private perks = new PerkSystem();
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
      (type) => this.onRatKilled(type),
      (cue) => this.audio.bossCue(cue),
    );
    this.waves = new WaveSystem(
      this.rats,
      (wave, bossNotice) => this.hud.showWaveBanner(wave, bossNotice),
      () => (this.waves.wave % PERK_EVERY === 0 ? this.offerPerks() : this.waves.next()),
      () => this.endGame(true),
    );
    this.effects = new HitEffects(scene, ui.hitmarker);
    ui.overlay.addEventListener("click", (e) => this.onOverlayClick(e));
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
      this.baseWeapon,
      canvas,
      () => this.weaponView.muzzle(),
      () => {
        this.audio.shoot(this.weapons.weapon.projectile);
        this.weaponView.kick();
      },
      (point, killed) => {
        const { projectile } = this.weapons.weapon;
        this.effects.hit(point, killed, projectile);
        if (!killed) this.audio.hit(projectile); // si murió, suena el chillido de onRatKilled
      },
    );
    this.showMenu();
  }

  update(dt: number): void {
    this.damageFlash = Math.max(0, this.damageFlash - DAMAGE_FLASH_FADE * dt);
    this.ui.damage.style.opacity = String(this.damageFlash);
    if (this.state !== "playing") return;

    this.survived += dt;
    this.waves.update(dt);
    const damage = this.rats.update(dt);
    this.weapons.update(dt);
    this.weaponView.update(dt);
    this.threats.update(dt);
    this.effects.update(dt);

    if (damage > 0) {
      this.health -= damage;
      this.damageFlash = DAMAGE_FLASH_OPACITY;
      this.hud.hurt();
      this.audio.damage();
      if (this.health <= 0) this.endGame(false);
    }
    this.hud.update({
      health: this.health,
      maxHealth: this.maxHealth,
      wave: this.waves.wave,
      totalWaves: TOTAL_WAVES,
      money: this.money,
    });
  }

  private get maxHealth(): number {
    return CHARACTERS[this.progress.character].maxHealth + this.perks.total("maxHealth");
  }

  /** Arma elegida con la cadencia del personaje, antes de los perks. */
  private get baseWeapon(): WeaponDef {
    const weapon = WEAPONS[this.progress.weapon];
    return { ...weapon, fireRate: weapon.fireRate * CHARACTERS[this.progress.character].fireRate };
  }

  private onRatKilled(type: RatType): void {
    this.kills++;
    this.money += type.reward;
    this.audio.squeak(type.size);
    if (Math.random() < this.perks.total("healChance")) {
      this.health = Math.min(this.maxHealth, this.health + this.perks.total("healAmount"));
    }
  }

  /** Oleada limpia: congela la partida y muestra las tarjetas. */
  private offerPerks(): void {
    this.state = "perkChoice"; // antes de soltar el mouse, para que onLockChange no lo tome como pausa
    document.exitPointerLock();
    this.showOverlay("perks", perkScreen(this.perks.roll(PERK_CHOICES)));
    this.enableButtonsSoon();
  }

  private choosePerk(id: PerkId): void {
    const previousMax = this.maxHealth;
    this.perks.take(id);
    this.health += this.maxHealth - previousMax; // la vida máxima nueva viene llena
    this.weapons.weapon = this.perks.applyToWeapon(this.baseWeapon);
    // Queda en pausa hasta recapturar el mouse; si el navegador lo rechaza, se ve la pantalla de pausa.
    this.state = "paused";
    this.ui.overlay.querySelectorAll("button").forEach((b) => (b.disabled = true));
    this.waves.next();
    this.player.lock(() => this.showOverlay("pause", pauseScreen()));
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
      this.ui.overlay.classList.add("hidden");
    } else if (this.state === "playing") {
      this.state = "paused";
      this.audio.suspend();
      this.showOverlay("pause", pauseScreen());
    }
  }

  private endGame(won: boolean): void {
    if (this.state === "gameOver") return;
    this.state = "gameOver";
    document.exitPointerLock();
    if (!won) this.audio.gameOver(); // música ahogada + "trombón triste" con el sonido de game over
    this.progress.earn(this.money);
    const seconds = Math.floor(this.survived);
    this.showOverlay(
      won ? "victory" : "gameOver",
      endScreen(won, { wave: this.waves.wave, seconds, kills: this.kills, money: this.money, total: this.progress.cheese }),
    );
    this.enableButtonsSoon();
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
      if (this.state === "paused") this.progress.earn(this.money); // abandonar también guarda el queso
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
    this.perks.clear();
    this.weapons.weapon = this.baseWeapon;
    this.health = this.maxHealth;
    this.survived = 0;
    this.kills = 0;
    this.money = 0;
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
    // En el menú y la tienda no hay partida: el HUD se oculta para no mostrar valores viejos.
    this.ui.hud.classList.toggle("hidden", kind === "menu" || kind === "shop");
    this.showOptions(false);
  }
}
