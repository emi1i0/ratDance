import "./lab.css";
import { CHARACTERS, type CharacterId } from "../data/characters";
import { GEAR, type GearId } from "../data/gear";
import { PERKS, type PerkId } from "../data/perks";
import { isBoss, RAT_TYPES, type RatTypeId } from "../data/rats";
import { THEMES, type ThemeId } from "../data/themes";
import { WEAPONS, type WeaponId } from "../data/weapons";
import type { Game } from "../game/Game";
import type { Run } from "../game/Run";
import { dress, TOTAL_WAVES } from "../systems/WaveSystem";

// Sala de pruebas: se abre con `/#pruebas`. Arma cualquier situación sin tener que jugar hasta ella.
// Usa las partes privadas de `Game` con corchetes (`game["run"]`): TypeScript lo permite y sigue
// revisando los tipos, y así el juego no tiene que exponer nada solo para esto.

const SETUP_KEY = "ratdance.lab.v1";
const LOW_HEALTH = 0.3; // fracción de la vida con "Siempre baja"

const LIVES = { normal: "Normal", full: "Inmortal", low: "Siempre baja" };
const SPEEDS = { 0.25: "x0,25", 1: "x1", 2: "x2" };
const GEAR_NAMES: Record<GearId, string> = { shades: "Anteojos", rambo: "Vincha", chefHat: "Gorro", headphones: "Auriculares" };
const SCREENS = { pause: "Pausa", perks: "Elegir perk", themes: "Elegir tema", won: "Ganaste", lost: "Perdiste", armory: "Armería", menu: "Menú" };

/** Lo elegido en el panel. Dura mientras la pestaña esté abierta, aunque se recargue la página. */
const DEFAULT_SETUP = {
  weapon: "" as WeaponId | "",
  character: "" as CharacterId | "",
  perks: {} as Partial<Record<PerkId, number>>,
  wave: 0, // 0 = sala libre: no sale nada solo
  theme: "calm" as ThemeId,
  gear: "" as GearId | "", // lo que llevan las que se sueltan
  life: "normal" as keyof typeof LIVES,
  oneShot: false,
  speed: 1,
};

export class Lab {
  private setup = loadSetup();
  private scroll = 0;

  constructor(private game: Game, private overlay: HTMLElement) {
    const progress = game["progress"];
    if (this.setup.weapon) progress.weapon = this.setup.weapon;
    if (this.setup.character) progress.character = this.setup.character;
    game.lab = this;
    // En captura: llega antes que el click de `Game`, que en pausa sigue la partida.
    overlay.addEventListener("click", (e) => this.onClick(e), true);
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      e.preventDefault();
      if (document.pointerLockElement) document.exitPointerLock(); // `Game` abre el panel al soltarse el mouse
      else this.open();
    });
    game["clearRun"]();
    this.open();
  }

  /** Le pone a una partida nueva los perks elegidos, en vez del que trae el Cocinero. */
  prepare(run: Run): Run {
    for (const id of Object.keys(PERKS) as PerkId[]) run.perks.set(id, this.setup.perks[id] ?? 0);
    run.gift = null;
    run.health = run.maxHealth;
    return run;
  }

  /** Arranca lo elegido: una oleada o la sala libre. */
  start(): void {
    const run = this.game["run"];
    const rats = this.game["rats"];
    const { wave, theme } = this.setup;
    if (wave > 0) {
      this.game["waves"].start(run.perks, wave, theme === "calm" ? null : run.playTheme(theme));
    } else {
      rats.healthScale = 1;
      rats.dark = THEMES[theme].dark ?? false;
    }
  }

  /** Va antes de simular cada cuadro: aplica los trucos y devuelve el tiempo que tiene que pasar. */
  tick(dt: number): number {
    const run = this.game["run"];
    if (this.setup.life === "full") run.health = Math.max(run.health, run.maxHealth);
    if (this.setup.life === "low") run.health = run.maxHealth * LOW_HEALTH;
    if (this.setup.oneShot) for (const rat of this.game["rats"].rats) rat.health = Math.min(rat.health, 1);
    return dt * this.setup.speed;
  }

  /** Congela lo que haya y muestra el panel, desde cualquier pantalla. */
  open(): void {
    const { game } = this;
    const state = game["state"];
    if (state === "armory") {
      if (!game["armory"].inside) game["armory"].skip(); // en pleno viaje por la ratonera
      game["armory"].leave();
    }
    if (state === "intro") game["endIntro"]();
    if (state === "menu" || state === "armory" || state === "gameOver") game["clearRun"]();
    else this.setup.perks = Object.fromEntries(game["run"].perks.active.map(({ id, level }) => [id, level])); // los elegidos jugando
    this.setup.weapon = game["progress"].weapon; // pudo cambiar en la armería
    this.setup.character = game["progress"].character;
    game["state"] = "paused";
    game["audio"].mask();
    game["weaponView"].show(game["weapons"].weapon);
    this.render();
  }

  private render(): void {
    this.game["tails"].update(this.game["rats"].rats);
    this.game["gear"].update(this.game["rats"].rats); // los accesorios de las recién soltadas
    sessionStorage.setItem(SETUP_KEY, JSON.stringify(this.setup));
    const { setup } = this;
    const { wave } = this.game["waves"];
    const alive = this.game["rats"].rats.length;
    const all = <T extends string>(from: Record<T, unknown>) => Object.keys(from) as T[];
    this.game["showOverlay"](
      "lab",
      `<div class="lab">` +
        `<header><h2>Sala de pruebas</h2><button data-action="play">Seguir</button></header>` +
        `<p>${wave ? `Oleada ${wave}` : "Sala libre"} · ${alive} ${alive === 1 ? "rata" : "ratas"} · Tab: volver acá</p>` +
        group("Arrancar", [
          chip("wave", 0, "Sala libre", setup.wave === 0),
          ...Array.from({ length: TOTAL_WAVES }, (_, i) => chip("wave", i + 1, String(i + 1), setup.wave === i + 1)),
        ]) +
        group("Tema", all(THEMES).map((id) => chip("theme", id, THEMES[id].name, setup.theme === id))) +
        group("Soltar", all(RAT_TYPES).map((id) => chip("rat", id, RAT_TYPES[id].name))) +
        group("Con", [chip("gear", "", "Nada", !setup.gear), ...all(GEAR).map((id) => chip("gear", id, GEAR_NAMES[id], setup.gear === id))]) +
        group("Sala", [chip("room", "clean", "Matar todas"), chip("room", "finish", "Terminar la oleada")]) +
        group("Presentar", all(RAT_TYPES).filter((id) => RAT_TYPES[id].boss).map((id) => chip("boss", id, RAT_TYPES[id].boss!.title))) +
        group("Pantallas", all(SCREENS).map((id) => chip("screen", id, SCREENS[id]))) +
        group("Arma", all(WEAPONS).map((id) => chip("weapon", id, WEAPONS[id].name, setup.weapon === id))) +
        group("Personaje", all(CHARACTERS).map((id) => chip("character", id, CHARACTERS[id].name, setup.character === id))) +
        group("Perks", [
          ...all(PERKS).map((id) => {
            const level = setup.perks[id] ?? 0;
            return chip("perk", id, `${PERKS[id].name} ${level}/${PERKS[id].levels.length}`, level > 0);
          }),
          chip("perk", "", "Sacar todos"),
        ]) +
        group("Vida", (Object.keys(LIVES) as (keyof typeof LIVES)[]).map((id) => chip("life", id, LIVES[id], setup.life === id))) +
        group("Ratas", [chip("oneShot", "", "Mueren de un tiro", setup.oneShot)]) +
        group("Velocidad", Object.entries(SPEEDS).map(([speed, text]) => chip("speed", speed, text, setup.speed === Number(speed)))) +
        `</div>`,
    );
    const panel = this.overlay.firstElementChild!;
    panel.scrollTop = this.scroll;
    panel.addEventListener("scroll", () => (this.scroll = panel.scrollTop));
  }

  private onClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (!target.closest(".lab") || target.closest("[data-action]")) return; // fuera del panel o "Seguir": lo atiende `Game`
    e.stopPropagation();
    const button = target.closest("button");
    if (button) this.pick(button.dataset.lab!, button.dataset.value!);
  }

  private pick(kind: string, value: string): void {
    const { game, setup } = this;
    if (kind === "wave") {
      setup.wave = Number(value);
      return this.restart();
    }
    if (kind === "boss") {
      const type = RAT_TYPES[value as RatTypeId];
      if (isBoss(type)) game["nextBoss"] = type;
      return this.play();
    }
    if (kind === "screen") return this.showScreen(value as keyof typeof SCREENS);

    if (kind === "rat") game["rats"].spawn(dress(RAT_TYPES[value as RatTypeId], setup.gear || undefined));
    else if (kind === "room") this.kill(value === "finish");
    else if (kind === "theme") setup.theme = value as ThemeId;
    else if (kind === "gear") setup.gear = value as GearId | "";
    else if (kind === "life") setup.life = value as keyof typeof LIVES;
    else if (kind === "oneShot") setup.oneShot = !setup.oneShot;
    else if (kind === "speed") setup.speed = Number(value);
    else {
      if (kind === "weapon") setup.weapon = game["progress"].weapon = value as WeaponId;
      if (kind === "character") setup.character = game["progress"].character = value as CharacterId;
      if (kind === "perk") this.cyclePerk(value as PerkId | "");
      this.reequip();
    }
    if (kind === "theme" && setup.wave === 0) this.start(); // en la sala libre, el Apagón se ve al toque
    this.render();
  }

  /** Cada click sube un nivel; después del último, vuelve a cero. */
  private cyclePerk(id: PerkId | ""): void {
    const { perks } = this.setup;
    if (!id) this.setup.perks = {};
    else perks[id] = ((perks[id] ?? 0) + 1) % (PERKS[id].levels.length + 1);
  }

  /** Cambia el equipo sin tocar las ratas ni la oleada. La vida vuelve llena y los contadores, a cero. */
  private reequip(): void {
    const { game } = this;
    const run = (game["run"] = game["newRun"]());
    game["waves"].perks = run.perks;
    game["weapons"].clear();
    game["weapons"].weapon = run.weapon;
    game["weaponView"].show(run.weapon);
  }

  private kill(finish: boolean): void {
    if (finish) this.game["waves"].skipRest();
    const rats = this.game["rats"];
    // De a vueltas: la Reina recién recibe daño cuando ya no queda su fila, y el Rey cae de a una.
    while (rats.rats.length) for (const rat of [...rats.rats]) rats.damage(rat, Infinity);
  }

  private showScreen(id: keyof typeof SCREENS): void {
    const { game } = this;
    if (id === "pause") game["showPause"]();
    else if (id === "perks") game["offerPerks"]();
    else if (id === "themes") game["offerThemes"]();
    else if (id === "armory") game["showArmory"]();
    else if (id === "menu") {
      game["clearRun"]();
      game["showMenu"]();
    } else game["endGame"](id === "won");
  }

  private play(): void {
    this.game["player"].lock(() => this.open());
  }

  private restart(): void {
    this.game["state"] = "gameOver"; // al capturar el mouse, `Game` arranca de cero y llama a `start`
    this.play();
  }
}

const group = (title: string, chips: string[]): string => `<section><h3>${title}</h3><div>${chips.join("")}</div></section>`;

const chip = (kind: string, value: string | number, text: string, on = false): string =>
  `<button data-lab="${kind}" data-value="${value}"${on ? ' class="on"' : ""}>${text}</button>`;

function loadSetup(): typeof DEFAULT_SETUP {
  try {
    return { ...DEFAULT_SETUP, perks: {}, ...JSON.parse(sessionStorage.getItem(SETUP_KEY) ?? "{}") };
  } catch {
    return { ...DEFAULT_SETUP, perks: {} };
  }
}
