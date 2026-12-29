// Ratas con facha: un accesorio le da una maña a la rata y duplica su queso.

export interface GearDef {
  armor?: number; // daño que absorbe antes de romperse
  speed?: number; // multiplica la velocidad
  feeds?: { perSecond: number; radius: number; upTo: number }; // cura a las de alrededor, hasta `upTo` veces su vida
  deaf?: boolean; // no se congela cuando se corta la música
}

export type GearId = "shades" | "rambo" | "chefHat" | "headphones";

export const GEAR: Record<GearId, GearDef> = {
  shades: { armor: 10 },
  rambo: { speed: 1.4 },
  // Pasa de la vida inicial a propósito: la mayoría muere de un tiro y curarla a tope no cambiaría nada.
  chefHat: { feeds: { perSecond: 5, radius: 6, upTo: 1.5 } },
  headphones: { deaf: true },
};

export const GEAR_REWARD = 2; // multiplica el queso

/** Qué parte de las que pueden llevar algo sale con facha. Se presentan en la 7 (la 6 presenta a la Conga). */
export const gearShare = (wave: number): number => (wave < 7 ? 0 : wave < 11 ? 0.15 : 0.25);
