import type { ProjectileId } from "../scene/projectileModels";
// Audio con la Web Audio API del navegador (sin Babylon): efectos sintetizados por código
// y música con intro + loop sin cortes (AudioBufferSourceNode con loopStart/loopEnd).

const MUSIC_LEVEL = 0.6; // música un poco por debajo de los efectos
const SFX_LEVEL = 1;
// Enmascaramiento en el game over: la música queda "ahogada" (sin agudos) y más baja.
const MASKED_CUTOFF = 350; // Hz del filtro pasa-bajos
const MASKED_LEVEL = 0.25; // fracción de MUSIC_LEVEL
const OPEN_CUTOFF = 20000; // filtro abierto: no se nota
const GAME_OVER_NOTE_GAP = 0.28; // segundos entre notas del trombón
// El daño es continuo (cada frame mientras te muerden): el sonido se repite como mucho así.
const DAMAGE_SOUND_COOLDOWN = 0.4; // segundos

/** Cómo tocar la música. Tiempos en segundos del archivo. */
export interface MusicCues {
  loopStart: number; // la intro suena una vez; después se repite loopStart → loopEnd
  loopEnd: number;
  skip?: [from: number, to: number]; // tramo de la intro a saltear (ej. un silencio de más)
}

/** Efecto en archivo: se toca solo el tramo útil (muchos archivos traen silencio de más). */
export interface SampleCue {
  url: string;
  start: number; // segundos
  duration: number;
}

/** Efecto que se usa como instrumento: se sabe en qué frecuencia suena para afinarlo. */
export interface InstrumentCue extends SampleCue {
  pitch: number; // Hz
}

const NOISE_LENGTH = 0.5; // segundos

export type RatCue = "windup" | "enrage" | "peek" | "vip" | "screech" | "scratch" | "silence" | "music" | "freeze" | "shove" | "clink" | "alone" | "covered" | "stumble";

export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private noiseBuffer?: AudioBuffer; // ruido blanco, se genera una sola vez
  private musicFilter!: BiquadFilterNode;
  private sfxBus!: GainNode;
  private volume = 1;
  private music: AudioBuffer | null = null;
  private musicCues: MusicCues = { loopStart: 0, loopEnd: 0 };
  private musicStarted = false;
  private damageSound: { buffer: AudioBuffer; cue: SampleCue } | null = null;
  private gameOverSound: { buffer: AudioBuffer; cue: InstrumentCue } | null = null;
  private nextDamageSoundAt = 0;

  constructor() {
    // En pausa la música sigue (ahogada): si cambiás de pestaña, silencio.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.ctx?.suspend();
      else void this.ctx?.resume();
    });
  }

  /**
   * Crea o reanuda el contexto. El navegador solo permite sonar después de una interacción
   * del usuario, así que se llama al capturar el mouse (que viene de un click).
   */
  resume(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      // Música → filtro pasa-bajos → master. El filtro queda abierto salvo en el game over.
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = "lowpass";
      this.musicFilter.frequency.value = OPEN_CUTOFF;
      this.musicFilter.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = MUSIC_LEVEL;
      this.musicBus.connect(this.musicFilter);
      this.sfxBus = this.bus(SFX_LEVEL);
    }
    void this.ctx.resume();
    this.startMusicIfReady();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.02);
  }

  async loadMusic(url: string, cues: MusicCues): Promise<void> {
    this.music = await decode(url);
    this.musicCues = cues;
    this.startMusicIfReady();
  }

  async loadDamageSound(cue: SampleCue): Promise<void> {
    this.damageSound = { buffer: await decode(cue.url), cue };
  }

  async loadGameOverSound(cue: InstrumentCue): Promise<void> {
    this.gameOverSound = { buffer: await decode(cue.url), cue };
  }

  /** Se puede llamar cada frame mientras hay daño: suena como mucho cada DAMAGE_SOUND_COOLDOWN. */
  damage(): void {
    const ctx = this.ctx;
    if (!ctx || !this.damageSound || ctx.currentTime < this.nextDamageSoundAt) return;
    this.nextDamageSoundAt = ctx.currentTime + DAMAGE_SOUND_COOLDOWN;
    const { buffer, cue } = this.damageSound;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = jitter(0.08); // variación de tono para que no suene idéntico
    source.connect(this.sfxBus);
    source.start(ctx.currentTime, cue.start, cue.duration);
  }

  /** Game over: ahoga la música y toca el "trombón triste" por encima. */
  gameOver(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    this.mask();

    // "Wah wah wah waaah" tocado con el sonido de game over como instrumento: cada nota es
    // el mismo sonido a otra velocidad (más rápido = más agudo), medio tono más abajo cada vez.
    if (!this.gameOverSound) return;
    const { buffer, cue } = this.gameOverSound;
    const notes = [698.46, 659.26, 622.25, 880]; // Fa5, Mi5, Re#5 y remate arriba en La5
    notes.forEach((freq, i) => {
      const start = t + 0.15 + i * GAME_OVER_NOTE_GAP;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = freq / cue.pitch;
      if (i === notes.length - 1) {
        // Vibrato en la última nota: oscila el "detune" (en cents) del sonido.
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 6;
        depth.gain.value = 45;
        lfo.connect(depth).connect(source.detune);
        lfo.start(start);
        lfo.stop(start + cue.duration * 1.2);
      }
      source.connect(this.sfxBus);
      source.start(start, cue.start, cue.duration);
    });
  }

  /** Música ahogada, como oída desde la vereda del boliche (pausa y game over). */
  mask(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicFilter.frequency.cancelScheduledValues(t);
    this.musicFilter.frequency.setTargetAtTime(MASKED_CUTOFF, t, 0.08);
    this.fadeMusic(MUSIC_LEVEL * MASKED_LEVEL);
  }

  /** Vuelve la música a la normalidad; `silent` si la DJ la tenía cortada. */
  unmask(silent = false): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    this.musicFilter.frequency.cancelScheduledValues(t);
    this.musicFilter.frequency.setTargetAtTime(OPEN_CUTOFF, t, 0.15);
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(silent ? 0 : MUSIC_LEVEL, t, 0.15);
  }

  shoot(projectile: ProjectileId): void {
    if (projectile === "cheese") {
      // "Pew" retro: onda cuadrada que cae de agudo a grave muy rápido.
      this.sweep("square", 900 * jitter(0.08), 160, 0.09, 0.18);
    } else if (projectile === "crumb") {
      // Golpe seco: estallido de ruido con un bombazo grave debajo.
      this.noise("lowpass", 2600 * jitter(0.1), 300, 0.38, 0.6);
      this.sweep("sine", 170 * jitter(0.05), 45, 0.32, 0.7);
    } else if (projectile === "record") {
      // "Fiu-fiu": scratch corto y el disco cortando el aire.
      this.noise("bandpass", 700, 2800 * jitter(0.1), 0.1, 0.7);
      this.sweep("sine", 420 * jitter(0.05), 760, 0.3, 0.18);
    } else if (projectile === "toast") {
      // "¡Clac!" de la palanca y el resorte que sube.
      this.noise("highpass", 1800, 2600, 0.04, 0.5);
      this.sweep("triangle", 320 * jitter(0.05), 980, 0.13, 0.4);
    } else {
      this.twang();
    }
  }

  /** Impacto que no mata. */
  hit(projectile: ProjectileId): void {
    if (projectile === "cheese") this.sweep("square", 260 * jitter(0.1), 90, 0.04, 0.25); // "tic" blando
    else if (projectile === "crumb") this.noise("bandpass", 2400 * jitter(0.2), 1500, 0.06, 0.5); // crujido
    else if (projectile === "record") this.sweep("square", 700 * jitter(0.1), 350, 0.04, 0.2); // "tac" de plástico
    else if (projectile === "toast") this.noise("lowpass", 900, 300, 0.07, 0.4); // golpe sordo
    else this.sweep("triangle", 1100 * jitter(0.08), 520, 0.05, 0.5); // "toc" de madera
  }

  explosion(): void {
    this.noise("lowpass", 1100 * jitter(0.1), 70, 0.45, 0.6);
    this.sweep("sine", 130 * jitter(0.08), 34, 0.4, 0.6);
  }

  /** Mordisco crocante y nota que sube. */
  heal(): void {
    this.noise("bandpass", 1600, 900, 0.07, 0.4);
    this.sweep("sine", 520, 1040, 0.18, 0.3);
  }

  /** Pausa: ráfaga de papel y golpe seco. */
  menuOpen(): void {
    this.noise("bandpass", 600, 5000, 0.16, 0.5);
    this.sweep("square", 220, 55, 0.18, 0.35);
  }

  /** Presentación de una jefa: entran las dos mitades y cae el "VS" (a la vez que en el CSS). */
  bossIntro(): void {
    this.noise("bandpass", 500, 4500, 0.2, 0.5);
    setTimeout(() => {
      this.explosion();
      this.sweep("sawtooth", 300, 60, 0.8, 0.25);
    }, 380);
  }

  /** Una sílaba de la Rata Rambo: gruñidito ronco. */
  talk(): void {
    const pitch = 170 * jitter(0.25);
    this.sweep("sawtooth", pitch, pitch * 0.75, 0.07, 0.14);
  }

  /** Compra: caja registradora. */
  buy(): void {
    this.noise("highpass", 2500, 5000, 0.06, 0.3);
    this.sweep("triangle", 1250, 1300, 0.12, 0.3);
    setTimeout(() => this.sweep("triangle", 1680, 1720, 0.4, 0.35), 90);
  }

  /** Cambiar de opción en un menú. */
  menuMove(): void {
    this.sweep("square", 520, 780, 0.05, 0.12);
  }

  /** Campanita aguda de impacto crítico, encima del sonido normal. */
  critical(): void {
    this.sweep("triangle", 1900, 2500, 0.12, 0.3);
  }

  /** "Tuang" de elástico: nota que baja mientras tiembla cada vez menos. */
  private twang(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(330 * jitter(0.05), t);
    osc.frequency.exponentialRampToValueAtTime(150, t + 0.6);
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 26;
    lfoDepth.gain.setValueAtTime(90, t);
    lfoDepth.gain.linearRampToValueAtTime(0, t + 0.6);
    lfo.connect(lfoDepth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + 0.62);
    this.play(osc, envelope(ctx, t, 0.3, 0.003, 0.6), t, 0.62);
    this.noise("highpass", 3000, 3000, 0.025, 0.25); // chasquido al soltarlo
  }

  /** Tono que se desliza de una frecuencia a otra. */
  private sweep(type: OscillatorType, from: number, to: number, duration: number, peak: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    this.play(osc, envelope(ctx, t, peak, 0.003, duration), t, duration + 0.02);
  }

  /** Ruido filtrado que se desliza de una frecuencia de corte a otra. */
  private noise(filterType: BiquadFilterType, from: number, to: number, duration: number, peak: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (!this.noiseBuffer) {
      this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_LENGTH, ctx.sampleRate);
      const samples = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + duration);
    source.connect(filter);
    this.play(source, envelope(ctx, t, peak, 0.002, duration), t, duration + 0.02, 0, filter);
  }

  /** Chillido al morir. Las ratas grandes chillan más grave. */
  squeak(ratSize: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const pitch = (2 / ratSize) * jitter(0.15);
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    // Sube de golpe y cae: "¡iiik!".
    osc.frequency.setValueAtTime(1500 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(2600 * pitch, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(1100 * pitch, t + 0.2);
    // Vibrato rápido para que suene a bicho y no a pitido.
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 38;
    lfoDepth.gain.value = 180 * pitch;
    lfo.connect(lfoDepth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + 0.24);
    this.play(osc, envelope(ctx, t, 0.3, 0.01, 0.22), t, 0.24);
  }

  /** Pasitos de una rata que se acerca fuera de la vista: dos golpecitos del lado del que viene. */
  footsteps(pan: number, behind: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const pitch = (behind ? 420 : 640) * jitter(0.08); // más grave si viene de atrás: el estéreo no lo distingue
    for (const delay of [0, 0.09]) {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, t + 0.05);
      this.play(osc, envelope(ctx, t, 0.45, 0.003, 0.06), t, 0.08, pan);
    }
  }

  /** "windup" sube (la jefa está por tirar), "enrage" es un rugido que cae, "vip" brilla y "screech" chilla. */
  ratCue(cue: RatCue): void {
    if (cue === "vip") {
      for (const [i, note] of [1568, 1976, 2349, 3136].entries()) {
        setTimeout(() => this.sweep("triangle", note, note, 0.25, 0.25), i * 80);
      }
      return;
    }
    if (cue === "peek") return this.sweep("sine", 1300 * jitter(0.1), 2100, 0.1, 0.18); // "¿iik?" al asomarse
    if (cue === "scratch") {
      // Disco rayado: la púa va y viene.
      for (const [i, [from, to]] of [[500, 2600], [2600, 400], [500, 3000], [3000, 250]].entries()) {
        setTimeout(() => this.noise("bandpass", from, to, 0.14, 0.9), i * 150);
      }
      return;
    }
    if (cue === "silence") return this.fadeMusic(0);
    if (cue === "freeze") {
      this.sweep("sawtooth", 700, 60, 0.45, 0.3); // el tocadiscos se queda sin corriente
      return this.fadeMusic(0);
    }
    if (cue === "alone") return this.sweep("sawtooth", 900, 180, 0.6, 0.25); // "¿y mi conga?"
    if (cue === "stumble") {
      this.noise("lowpass", 700, 120, 0.3, 0.6); // tropiezan
      return this.sweep("square", 260, 620, 0.5, 0.15); // y agarran más vuelo
    }
    if (cue === "covered") {
      for (const [i, note] of [392, 523, 659].entries()) setTimeout(() => this.sweep("square", note, note, 0.12, 0.18), i * 110); // corneta
      return;
    }
    if (cue === "clink") return this.sweep("triangle", 3200 * jitter(0.05), 2400, 0.12, 0.3); // vidrio
    if (cue === "shove") {
      this.sweep("square", 190, 45, 0.25, 0.3); // manotazo
      return this.sweep("sine", 500, 1300, 0.35, 0.12); // salen volando
    }
    if (cue === "music") return this.fadeMusic(MUSIC_LEVEL);
    if (cue === "screech") {
      this.sweep("sawtooth", 2400 * jitter(0.08), 3600, 0.12, 0.16);
      this.sweep("square", 3100 * jitter(0.08), 1500, 0.35, 0.12);
      return;
    }
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const [from, to, duration] = cue === "windup" ? [140, 420, 0.7] : [520, 70, 1.1];
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    this.play(osc, envelope(ctx, t, 0.3, 0.05, duration), t, duration + 0.05);
  }

  private fadeMusic(level: number): void {
    if (!this.ctx) return;
    const { currentTime } = this.ctx;
    this.musicBus.gain.cancelScheduledValues(currentTime);
    this.musicBus.gain.setTargetAtTime(level, currentTime, 0.03);
  }

  private bus(level: number): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.value = level;
    gain.connect(this.master);
    return gain;
  }

  /** `output` es de dónde se toma el sonido si la fuente pasa antes por un filtro. */
  private play(
    source: AudioScheduledSourceNode,
    env: GainNode,
    start: number,
    duration: number,
    pan = 0,
    output: AudioNode = source,
  ): void {
    // StereoPanner: reparte el sonido entre izquierda (-1) y derecha (1).
    const panner = new StereoPannerNode(this.ctx!, { pan });
    output.connect(env).connect(panner).connect(this.sfxBus);
    source.start(start);
    source.stop(start + duration);
  }

  private startMusicIfReady(): void {
    if (!this.ctx || !this.music || this.musicStarted) return;
    const { loopStart, loopEnd, skip } = this.musicCues;
    const t0 = this.ctx.currentTime + 0.05; // margen para programar todo con exactitud

    // Con skip: una fuente toca el principio hasta skip[0] y la otra arranca en ese mismo
    // instante desde skip[1]. Web Audio programa ambas con precisión de muestra.
    let mainStart = t0;
    let mainOffset = 0;
    if (skip) {
      const intro = this.ctx.createBufferSource();
      intro.buffer = this.music;
      intro.connect(this.musicBus);
      intro.start(t0, 0, skip[0]);
      mainStart = t0 + skip[0];
      mainOffset = skip[1];
    }

    const main = this.ctx.createBufferSource();
    main.buffer = this.music;
    main.loop = true;
    main.loopStart = loopStart;
    main.loopEnd = loopEnd;
    main.connect(this.musicBus);
    main.start(mainStart, mainOffset);
    this.musicStarted = true;
  }
}

/** Descarga y decodifica un archivo de audio. */
async function decode(url: string): Promise<AudioBuffer> {
  const data = await (await fetch(url)).arrayBuffer();
  // decodeAudioData necesita un contexto; uno offline alcanza y no requiere interacción.
  return new OfflineAudioContext(2, 1, 44100).decodeAudioData(data);
}

/** Envolvente de volumen: sube en `attack` segundos y se apaga en `decay`. */
function envelope(ctx: AudioContext, t: number, peak: number, attack: number, decay: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return gain;
}

/** Factor al azar alrededor de 1 (±amount) para que los sonidos repetidos no suenen idénticos. */
function jitter(amount: number): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}
