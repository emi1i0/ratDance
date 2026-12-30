import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { CHARACTERS, type CharacterId } from "../data/characters";
import { JOBS, type JobId } from "../data/jobs";
import { ROOM_HALF } from "../data/room";
import { priceOf } from "../data/shop";
import { WEAPONS, type WeaponId } from "../data/weapons";
import type { Progress } from "../save/progress";
import { type ArmoryItem, ArmoryScene } from "../scene/armory";
import type { AudioSystem } from "../systems/AudioSystem";
import type { PlayerView } from "../systems/PlayerView";
import { armoryScreen, armoryTicket, chatScreen } from "../ui/screens";

const TUNNEL_TIME = 0.85; // segundos hasta la ratonera
const HOLE = new Vector3(0, 2.6, ROOM_HALF - 0.6); // la ratonera grande de la pared del frente
const TALK_SPEED = 38; // letras por segundo

const LINES = {
  hello: "Llegaste. Afuera están bailando, así que elegí rápido. Y si buscás trabajo, charlemos.",
  character: "Buen fierro. ¿Y quién lo va a llevar?",
  sold: "Trato hecho. Sin devolución.",
  noJobs: "No me queda nada para pedirte. Hoy bailá tranquilo, te lo ganaste.",
  accepted: ["Así me gusta. Volvé entero.", "Trato. Yo no te dije nada.", "Sabía que podía contar con vos."],
  broke: "Con ese queso no me alcanza ni para la cáscara.",
};

/** Elegir equipo antes de la partida: primero el arma, después el personaje. Lo que no tenés, se compra. */
export class Armory {
  /** Si se dibuja el cuartito en lugar de la alacena. */
  inside = false;
  private view: ArmoryScene;
  private step: ArmoryItem["kind"] = "weapon";
  private index = 0;
  private chatting = false;
  private offer: JobId | null = null; // el encargo del que se está hablando
  private tunnel: { time: number; from: Vector3; yaw: number; pitch: number } | null = null;
  private line = "";
  private said = 0; // letras de la frase que ya se ven

  constructor(
    engine: AbstractEngine,
    private player: PlayerView,
    private progress: Progress,
    private audio: AudioSystem,
    private overlay: HTMLElement,
    private showOverlay: (kind: "tunnel" | "armory" | "chat", html: string) => void,
  ) {
    this.view = new ArmoryScene(engine);
  }

  get scene() {
    return this.view.scene;
  }

  /** Volando hacia la ratonera. */
  get flying(): boolean {
    return this.tunnel !== null;
  }

  /** Desde el menú se llega volando hacia la ratonera; `direct` va derecho al cuartito. */
  enter(direct: boolean): void {
    if (direct || matchMedia("(prefers-reduced-motion: reduce)").matches) return this.arrive();
    const { position, rotation } = this.player.camera;
    const yaw = Math.atan2(Math.sin(rotation.y), Math.cos(rotation.y)); // entre -π y π: gira por el lado corto
    this.tunnel = { time: 0, from: position.clone(), yaw, pitch: rotation.x };
    this.audio.menuOpen();
    this.showOverlay("tunnel", "");
  }

  /** Saltea el viaje por la ratonera. */
  skip(): void {
    if (this.tunnel) this.arrive();
  }

  leave(): void {
    this.inside = false;
  }

  update(dt: number): void {
    if (this.tunnel) return this.fly(this.tunnel, dt);
    if (!this.inside) return;
    this.view.update(dt);
    if (this.said < this.line.length) {
      const before = Math.floor(this.said / 3);
      this.said = Math.min(this.line.length, this.said + TALK_SPEED * dt);
      if (Math.floor(this.said / 3) > before) this.audio.talk();
      this.writeSpeech();
    }
  }

  /** Pasa al objeto siguiente (1) o al anterior (-1). */
  turn(step: 1 | -1): void {
    if (this.chatting) return this.reply("next");
    this.index = (this.index + step + this.items.length) % this.items.length;
    this.audio.menuMove();
    this.refresh();
    this.say(this.item.pitch);
  }

  /** Botón principal: compra lo que falta comprar o avanza. Devuelve true si ya está todo elegido. */
  confirm(): boolean {
    if (!this.owned) {
      const canPay = this.progress.cheese >= priceOf(this.item);
      if (canPay) {
        this.pick();
        this.audio.buy();
        this.refresh();
      }
      this.say(canPay ? LINES.sold : LINES.broke);
      return false;
    }
    this.pick();
    if (this.step === "character") return true;
    this.open("character", LINES.character);
    return false;
  }

  /** Se acerca a la Rata a hablar de encargos: arranca por el que está en curso. */
  talk(): void {
    this.chatting = true;
    this.view.talk(true);
    this.audio.menuOpen();
    this.offerJob(this.progress.jobId);
  }

  /** Lo que se le contesta en la charla. */
  reply(answer: "accept" | "tip" | "next"): void {
    const { progress, offer } = this;
    if (!offer) return;
    if (answer === "tip") return this.say(JOBS[offer].tip);
    if (answer === "accept") {
      progress.takeJob(offer);
      this.audio.buy();
      this.showChat("back");
      return this.say(LINES.accepted[Math.floor(Math.random() * LINES.accepted.length)]);
    }
    const pending = progress.pendingJobs;
    this.audio.menuMove();
    this.offerJob(pending[(pending.indexOf(offer) + 1) % pending.length], "next");
  }

  private offerJob(id: JobId | null, focus?: string): void {
    this.offer = id;
    this.showChat(focus);
    this.say(id ? JOBS[id].pitch : LINES.noJobs);
  }

  /** Redibuja la charla con el foco en la respuesta `focus`, o en la primera. */
  private showChat(focus?: string): void {
    const { progress, offer, overlay } = this;
    this.showOverlay("chat", chatScreen(offer, offer === progress.jobId, progress.pendingJobs.length));
    const button = overlay.querySelector<HTMLElement>(`[data-reply="${focus}"], [data-action="${focus}"]`) ?? overlay.querySelector("button");
    button?.focus();
  }

  /** Vuelve al paso anterior. Devuelve true si era el primero (hay que salir al menú). */
  back(): boolean {
    if (this.chatting) {
      this.open(this.step, this.step === "weapon" ? this.weaponPitch : LINES.character);
      return false;
    }
    if (this.step === "weapon") return true;
    this.open("weapon", this.weaponPitch);
    return false;
  }

  private get weaponPitch(): string {
    return WEAPONS[this.progress.weapon].pitch;
  }

  private get items(): string[] {
    return Object.keys(this.step === "weapon" ? WEAPONS : CHARACTERS);
  }

  private get current(): ArmoryItem {
    const id = this.items[this.index];
    return this.step === "weapon" ? { kind: "weapon", id: id as WeaponId } : { kind: "character", id: id as CharacterId };
  }

  private get item() {
    const current = this.current;
    return current.kind === "weapon" ? WEAPONS[current.id] : CHARACTERS[current.id];
  }

  private get owned(): boolean {
    const current = this.current;
    return current.kind === "weapon" ? this.progress.ownsWeapon(current.id) : this.progress.ownsCharacter(current.id);
  }

  private pick(): void {
    const current = this.current;
    if (current.kind === "weapon") this.progress.pickWeapon(current.id);
    else this.progress.pickCharacter(current.id);
  }

  private fly(tunnel: NonNullable<Armory["tunnel"]>, dt: number): void {
    tunnel.time += dt;
    const t = Math.min(1, tunnel.time / TUNNEL_TIME);
    const { camera } = this.player;
    const look = 1 - (1 - Math.min(1, t * 2)) ** 2; // primero mira a la ratonera...
    camera.rotation.set(tunnel.pitch * (1 - look), tunnel.yaw * (1 - look), Math.sin(t * Math.PI) * 0.12);
    Vector3.LerpToRef(tunnel.from, HOLE, t ** 3, camera.position); // ...y acelera hasta meterse
    if (t >= 1) this.arrive();
  }

  private arrive(): void {
    if (this.tunnel) {
      this.player.camera.position.copyFrom(this.tunnel.from); // la partida arranca desde el centro
      this.player.camera.rotation.set(0, 0, 0);
      this.tunnel = null;
    }
    this.inside = true;
    this.view.enter();
    const { justPaid } = this.progress;
    this.progress.justPaid = null;
    this.open("weapon", justPaid ? JOBS[justPaid].thanks : LINES.hello);
  }

  /** Abre un paso con lo que ya estaba elegido sobre la lata. */
  private open(step: ArmoryItem["kind"], line: string): void {
    this.chatting = false;
    this.view.talk(false);
    this.step = step;
    this.index = this.items.indexOf(step === "weapon" ? this.progress.weapon : this.progress.character);
    this.audio.menuOpen();
    this.showOverlay("armory", armoryScreen(step));
    this.refresh();
    this.say(line);
    this.overlay.querySelector<HTMLElement>('[data-action="pick"]')?.focus();
  }

  /** Muestra el objeto actual: modelo, ficha y botón. */
  private refresh(): void {
    const { overlay, owned } = this;
    this.view.show(this.current, owned);
    const ticket = overlay.querySelector(".ticket")!;
    ticket.innerHTML = armoryTicket(this.current, owned, this.progress.cheese);
    overlay.querySelector(".picker span")!.textContent = `${this.index + 1}/${this.items.length}`;
    // El botón ya tiene los tres textos: así no se redibuja y no pierde el foco.
    overlay.querySelector<HTMLElement>('[data-action="pick"]')!.dataset.mode = !owned ? "buy" : this.step === "weapon" ? "take" : "go";
  }

  private say(line: string): void {
    this.line = line;
    this.said = 0;
    this.writeSpeech();
  }

  private writeSpeech(): void {
    const [said, unsaid] = this.overlay.querySelectorAll(".speech span");
    const letters = Math.floor(this.said);
    said.textContent = this.line.slice(0, letters);
    unsaid.textContent = this.line.slice(letters);
  }
}
