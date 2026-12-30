const LOW_HEALTH_RATIO = 0.3;

export interface HudData {
  health: number;
  maxHealth: number;
  wave: number;
  totalWaves: number;
  money: number;
  job: string; // encargo de la Rata; vacío si no hay
  jobDone: boolean;
  passive: string; // estado de la pasiva del personaje
}

/** HUD en HTML sobre el canvas: vida (queso), oleada, dinero y cartel de inicio de oleada. */
export class Hud {
  private health: HTMLElement;
  private healthFill: HTMLElement;
  private healthGhost: HTMLElement;
  private healthText: HTMLElement;
  private waveText: HTMLElement;
  private moneyText: HTMLElement;
  private jobText: HTMLElement;
  private passiveText: HTMLElement;
  private banner: HTMLElement;
  private noticeText: HTMLElement;
  private last = { health: -1, maxHealth: -1, wave: -1, money: -1, passive: "", job: "" };

  constructor(private root: HTMLElement) {
    const get = (selector: string) => root.querySelector(selector) as HTMLElement;
    this.health = get(".health");
    this.healthFill = get(".cheese-fill");
    this.healthGhost = get(".cheese-ghost");
    this.healthText = get(".health-text");
    this.waveText = get(".wave");
    this.moneyText = get(".money");
    this.jobText = get(".job");
    this.passiveText = get(".passive");
    this.banner = get(".banner");
    this.noticeText = get(".notice");

    // Las animaciones de "una sola vez" se quitan solas al terminar, para poder repetirlas.
    for (const el of [root, this.moneyText, this.health]) {
      el.addEventListener("animationend", (e) => {
        if (e.target === el) el.classList.remove("hurt", "bump", "heal");
      });
    }
  }

  /** Se llama cada frame; solo toca el DOM cuando algo cambió. */
  update({ health, maxHealth, wave, totalWaves, money, passive, job, jobDone }: HudData): void {
    const hp = Math.max(0, Math.ceil(health));
    if (hp !== this.last.health || maxHealth !== this.last.maxHealth) {
      const width = `${Math.min(1, hp / maxHealth) * 100}%`;
      this.healthFill.style.width = width;
      this.healthGhost.style.width = width; // el CSS le da retraso: queda el rastro rosa
      this.healthText.textContent = String(hp);
      this.health.classList.toggle("over", hp > maxHealth); // reserva de Bajón de Medianoche
      this.health.classList.toggle("low", hp / maxHealth <= LOW_HEALTH_RATIO);
      this.last.health = hp;
      this.last.maxHealth = maxHealth;
    }
    if (wave !== this.last.wave) {
      this.waveText.textContent = `Oleada ${wave}/${totalWaves}`;
      this.last.wave = wave;
    }
    if (job !== this.last.job) {
      this.jobText.textContent = job;
      this.last.job = job;
    }
    this.jobText.classList.toggle("done", jobDone);
    if (passive !== this.last.passive) {
      this.passiveText.textContent = passive;
      this.last.passive = passive;
    }
    if (money !== this.last.money) {
      this.moneyText.textContent = String(money);
      if (money > this.last.money && this.last.money >= 0) this.moneyText.classList.add("bump");
      this.last.money = money;
    }
  }

  /** Sacudida del HUD al recibir daño. Con daño continuo se repite cada vez que termina. */
  hurt(): void {
    this.root.classList.add("hurt");
  }

  heal(): void {
    this.health.classList.add("heal");
  }

  /** Aviso corto y fijo bajo la mira; vacío lo saca. */
  notice(text: string): void {
    this.noticeText.textContent = text;
  }

  showWaveBanner(wave: number, notice?: string): void {
    this.banner.innerHTML = `Oleada ${wave}` + (notice ? `<small>${notice}</small>` : "");
    // Reiniciar la animación CSS: sacar la clase, forzar reflow y volver a ponerla.
    this.banner.classList.remove("show");
    void this.banner.offsetWidth;
    this.banner.classList.add("show");
  }
}
