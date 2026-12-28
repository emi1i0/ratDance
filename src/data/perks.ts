// Perks de la partida (primera tanda; el catálogo completo está en docs/posibles_perks.md).
// Los valores de cada nivel son totales, no se suman a los del nivel anterior.

export interface PerkModifiers {
  damage: number; // fracción que se suma al daño (0.15 = +15%)
  fireRate: number; // fracción que se suma a la cadencia
  projectileSpeed: number; // fracción que se suma a la velocidad del proyectil
  maxHealth: number; // puntos de vida extra
  projectiles: number; // proyectiles extra por disparo
  healChance: number; // probabilidad (0 a 1) de curarse al matar
  healAmount: number; // puntos que cura
}

export interface PerkLevel {
  text: string; // lo que se lee en la tarjeta
  mods: Partial<PerkModifiers>;
}

export interface PerkDef {
  name: string;
  flavor: string;
  levels: PerkLevel[];
}

export type PerkId = "cheddar" | "hihat" | "spices" | "cup" | "volley" | "munchies";

export const PERKS: Record<PerkId, PerkDef> = {
  cheddar: {
    name: "Cheddar Caliente",
    flavor: "Servido a 200°C directo a los bigotes.",
    levels: [
      { text: "+15% de daño", mods: { damage: 0.15 } },
      { text: "+30% de daño", mods: { damage: 0.3 } },
      { text: "+45% de daño", mods: { damage: 0.45 } },
    ],
  },
  hihat: {
    name: "Golpe de Hi-Hat",
    flavor: "Tss-tss-tss-tss... el ritmo no puede parar.",
    levels: [
      { text: "+12% de cadencia", mods: { fireRate: 0.12 } },
      { text: "+24% de cadencia", mods: { fireRate: 0.24 } },
      { text: "+36% de cadencia", mods: { fireRate: 0.36 } },
    ],
  },
  spices: {
    name: "Especias de Frasco",
    flavor: "Pimienta negra molida a match 2.",
    levels: [
      { text: "+25% de velocidad de proyectil", mods: { projectileSpeed: 0.25 } },
      { text: "+50% de velocidad de proyectil", mods: { projectileSpeed: 0.5 } },
      { text: "+75% de velocidad de proyectil", mods: { projectileSpeed: 0.75 } },
    ],
  },
  cup: {
    name: "Vaso Descartable Extra",
    flavor: "Un trago más antes del colapso.",
    levels: [
      { text: "+20 de vida máxima", mods: { maxHealth: 20 } },
      { text: "+40 de vida máxima", mods: { maxHealth: 40 } },
      { text: "+60 de vida máxima", mods: { maxHealth: 60 } },
    ],
  },
  volley: {
    name: "Salva de Boliche",
    flavor: "Para los que disparan primero y apuntan después.",
    levels: [
      { text: "+1 proyectil, -15% de daño", mods: { projectiles: 1, damage: -0.15 } },
      { text: "+2 proyectiles, -10% de daño", mods: { projectiles: 2, damage: -0.1 } },
      { text: "+3 proyectiles", mods: { projectiles: 3 } },
    ],
  },
  munchies: {
    name: "Bajón de Medianoche",
    flavor: "Comer del piso es legal si pasaron menos de 5 segundos.",
    levels: [
      { text: "8% de curar 3 al matar", mods: { healChance: 0.08, healAmount: 3 } },
      { text: "14% de curar 5 al matar", mods: { healChance: 0.14, healAmount: 5 } },
      { text: "20% de curar 7 al matar", mods: { healChance: 0.2, healAmount: 7 } },
    ],
  },
};
