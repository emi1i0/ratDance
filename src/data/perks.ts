// Perks de la partida (primera tanda; el catálogo completo está en docs/posibles_perks.md).
// Los valores de cada nivel son totales, no se suman a los del nivel anterior.

export interface PerkModifiers {
  damage: number; // fracción que se suma al daño (0.15 = +15%)
  fireRate: number; // fracción que se suma a la cadencia
  projectileSpeed: number; // fracción que se suma a la velocidad del proyectil
  maxHealth: number; // puntos de vida extra
  projectiles: number; // proyectiles extra por disparo
  extraDamage: number; // daño de cada proyectil extra, como fracción del daño del arma
  spread: number; // fracción que se suma a la dispersión (-0.2 = 20% más cerrado)
  critChance: number; // probabilidad (0 a 1) de impacto crítico
  healChance: number; // probabilidad (0 a 1) de curarse al matar
  healAmount: number; // puntos que cura
  overheal: number; // hasta cuánto puede pasar la vida máxima al curarse
}

export interface PerkLevel {
  text: string; // lo que se lee en la tarjeta
  mods: Partial<PerkModifiers>;
}

export interface PerkDef {
  name: string;
  flavor: string;
  needsFan?: boolean; // solo se ofrece si el arma tira más de un proyectil
  singleShot?: boolean; // solo se ofrece si el arma, de fábrica, tira un solo proyectil
  levels: PerkLevel[];
}

export type PerkId = "cheddar" | "hihat" | "spices" | "cup" | "volley" | "munchies" | "grater";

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
      { text: "+20% de cadencia", mods: { fireRate: 0.2 } },
      { text: "+40% de cadencia", mods: { fireRate: 0.4 } },
      { text: "+60% de cadencia", mods: { fireRate: 0.6 } },
    ],
  },
  spices: {
    name: "Especias de Frasco",
    flavor: "Pimienta negra molida a match 2.",
    levels: [
      { text: "+25% de velocidad de proyectil, +10% de daño", mods: { projectileSpeed: 0.25, damage: 0.1 } },
      { text: "+50% de velocidad de proyectil, +20% de daño", mods: { projectileSpeed: 0.5, damage: 0.2 } },
      { text: "+75% de velocidad de proyectil, +30% de daño", mods: { projectileSpeed: 0.75, damage: 0.3 } },
    ],
  },
  cup: {
    name: "Vaso Descartable Extra",
    flavor: "Un trago más antes del colapso.",
    levels: [
      { text: "+40 de vida máxima", mods: { maxHealth: 40 } },
      { text: "+80 de vida máxima", mods: { maxHealth: 80 } },
      { text: "+120 de vida máxima", mods: { maxHealth: 120 } },
    ],
  },
  volley: {
    name: "Salva de Boliche",
    flavor: "Para los que disparan primero y apuntan después.",
    singleShot: true, // a las de abanico los tiros de más les quedan muy afuera
    levels: [
      { text: "+1 proyectil al 20% de daño", mods: { projectiles: 1, extraDamage: 0.2 } },
      { text: "+2 proyectiles al 20% de daño", mods: { projectiles: 2, extraDamage: 0.2 } },
      { text: "+3 proyectiles al 20% de daño", mods: { projectiles: 3, extraDamage: 0.2 } },
    ],
  },
  munchies: {
    name: "Bajón de Medianoche",
    flavor: "Comer del piso es legal si pasaron menos de 5 segundos.",
    levels: [
      { text: "12% de curar 4 al matar, hasta 25 sobre tu máximo", mods: { healChance: 0.12, healAmount: 4, overheal: 25 } },
      { text: "18% de curar 6 al matar, hasta 50 sobre tu máximo", mods: { healChance: 0.18, healAmount: 6, overheal: 50 } },
      { text: "25% de curar 7 al matar, hasta 75 sobre tu máximo", mods: { healChance: 0.25, healAmount: 7, overheal: 75 } },
    ],
  },
  grater: {
    name: "Rallador de Precisión",
    flavor: "Cortado en láminas perfectas.",
    needsFan: true,
    levels: [
      { text: "Abanico 25% más cerrado, 10% de crítico", mods: { spread: -0.25, critChance: 0.1 } },
      { text: "Abanico 50% más cerrado, 20% de crítico", mods: { spread: -0.5, critChance: 0.2 } },
      { text: "Abanico 70% más cerrado, 30% de crítico", mods: { spread: -0.7, critChance: 0.3 } },
    ],
  },
};
