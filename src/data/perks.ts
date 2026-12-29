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
  backEvery: number; // cada cuántos segundos un tiro sale también hacia la más cercana de atrás (0 = nunca)
  pierce: number; // a cuántas ratas más le pega un tiro que mata
  blastDamage: number; // daño de la explosión de cada rata que muere
  blastRadius: number;
  freezeEvery: number; // cada cuántas muertes se congelan todas (0 = nunca)
  freezeTime: number; // segundos que quedan congeladas
  lastStand: number; // fracción que se suma a la cadencia con poca vida
  extraVips: number; // VIP doradas de más en cada oleada
  vipDamage: number; // fracción que suma al daño cada VIP que mataste en la partida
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
  directHit?: boolean; // no se ofrece con las armas que ya explotan o atraviesan
  noSplash?: boolean; // no se ofrece con las armas que ya explotan
  levels: PerkLevel[];
}

export type PerkId =
  | "cheddar"
  | "hihat"
  | "spices"
  | "cup"
  | "volley"
  | "munchies"
  | "grater"
  | "mirror"
  | "gatecrasher"
  | "yeast"
  | "stopMusic"
  | "lastSong"
  | "guestList"
  | "openBar";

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
  mirror: {
    name: "Espejito",
    flavor: "Lo que pasa atrás, también se baila.",
    levels: [
      { text: "Cada 6 s, tu tiro también sale hacia la más cercana de atrás", mods: { backEvery: 6 } },
      { text: "Cada 4 s, tu tiro también sale hacia la más cercana de atrás", mods: { backEvery: 4 } },
      { text: "Cada 2,5 s, tu tiro también sale hacia la más cercana de atrás", mods: { backEvery: 2.5 } },
    ],
  },
  gatecrasher: {
    name: "Colado",
    flavor: "Dijo que era amigo del DJ.",
    directHit: true,
    levels: [
      { text: "El tiro que mata sigue de largo hasta 1 rata más", mods: { pierce: 1 } },
      { text: "El tiro que mata sigue hasta 2 ratas más, +10% de daño", mods: { pierce: 2, damage: 0.1 } },
      { text: "El tiro que mata sigue hasta 4 ratas más, +20% de daño", mods: { pierce: 4, damage: 0.2 } },
    ],
  },
  yeast: {
    name: "Explosión de Levadura",
    flavor: "Demasiado pan fermentado en un cuerpo tan diminuto.",
    noSplash: true,
    levels: [
      { text: "Al morir explotan: 6 de daño alrededor", mods: { blastDamage: 6, blastRadius: 3 } },
      { text: "Al morir explotan: 10 de daño alrededor. +5% de daño en tus tiros", mods: { blastDamage: 10, blastRadius: 3.25, damage: 0.05 } },
      { text: "Al morir explotan: 14 de daño alrededor. +10% de daño en tus tiros", mods: { blastDamage: 14, blastRadius: 3.5, damage: 0.1 } },
    ],
  },
  stopMusic: {
    name: "Paren la Música",
    flavor: "¿Quién desenchufó el parlante?",
    levels: [
      { text: "Cada 18 muertes, todas se congelan 3 s", mods: { freezeEvery: 18, freezeTime: 3 } },
      { text: "Cada 14 muertes, todas se congelan 3,5 s", mods: { freezeEvery: 14, freezeTime: 3.5 } },
      { text: "Cada 10 muertes, todas se congelan 4 s", mods: { freezeEvery: 10, freezeTime: 4 } },
    ],
  },
  lastSong: {
    name: "Último Tema",
    flavor: "Uno más y nos vamos. Uno más.",
    levels: [
      { text: "Con menos de la mitad de la vida, +50% de cadencia", mods: { lastStand: 0.5 } },
      { text: "Con menos de la mitad de la vida, +100% de cadencia", mods: { lastStand: 1 } },
      { text: "Con menos de la mitad de la vida, +150% de cadencia", mods: { lastStand: 1.5 } },
    ],
  },
  guestList: {
    name: "Lista de Invitados",
    flavor: "Dicen que vienen de parte de alguien.",
    levels: [
      { text: "Una VIP más por oleada; cada una que matás suma 5% de daño", mods: { extraVips: 1, vipDamage: 0.05 } },
      { text: "Una VIP más por oleada; cada una que matás suma 8% de daño", mods: { extraVips: 1, vipDamage: 0.08 } },
      { text: "Una VIP más por oleada; cada una que matás suma 12% de daño", mods: { extraVips: 1, vipDamage: 0.12 } },
    ],
  },
  openBar: {
    name: "Barra Libre",
    flavor: "Mañana es otro problema.",
    levels: [{ text: "+40% de daño, pero -40 de vida máxima", mods: { damage: 0.4, maxHealth: -40 } }],
  },
};
