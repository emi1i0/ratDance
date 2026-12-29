import type { WaveDef } from "./waves";

// Temas: antes de algunas oleadas se elige entre dos. Cambian esa oleada y pagan al limpiarla.

export interface ThemeDef {
  name: string;
  text: string; // qué cambia
  flavor: string;
  hard: boolean; // siempre se ofrece uno de cada
  cheese: number; // multiplica el queso ganado en la oleada
  heal: number; // vida que da al limpiarla
  size?: number; // multiplica el tamaño de las ratas
  speed?: number; // multiplica su velocidad
  dark?: boolean; // focos apagados: se ve lo cercano y lo que ilumina la linterna
  rats?: (total: number) => WaveDef["rats"]; // qué sale, según cuántas ratas traía la oleada
}

export type ThemeId = "calm" | "rush" | "chonks" | "congas" | "blackout";

// Antes de cuáles se elige. No caen junto a un perk, una jefa ni la presentación de una rata nueva.
export const THEME_WAVES = [9, 12, 14];

export const THEMES: Record<ThemeId, ThemeDef> = {
  calm: { name: "Noche Tranquila", text: "La oleada de siempre", flavor: "Un lento y a casa.", hard: false, cheese: 1, heal: 0 },
  rush: {
    name: "Hora Loca",
    text: "Ratas más chiquitas y más rápidas",
    flavor: "¿Quién repartió los silbatos?",
    hard: true,
    cheese: 2,
    heal: 30,
    size: 0.7,
    speed: 1.2,
  },
  chonks: {
    name: "Noche de Gordas",
    text: "La mitad de las ratas, pero todas Gorditas y apuradas",
    flavor: "Reforzaron el piso por las dudas.",
    hard: false,
    cheese: 1.5,
    heal: 0,
    speed: 1.3,
    rats: (total) => ({ chonk: Math.round(total / 2) }),
  },
  congas: {
    name: "Conga General",
    text: "Solo congas, una atrás de otra",
    flavor: "Agarrate de la cintura de adelante.",
    hard: false,
    cheese: 1.5,
    heal: 0,
    rats: (total) => ({ conga: Math.round(total / 3) }),
  },
  blackout: {
    name: "Apagón",
    text: "Sin luces: solo ves lo cercano y lo que apuntás con la linterna",
    flavor: "Alguien enchufó la freidora.",
    hard: true,
    cheese: 2,
    heal: 20,
    dark: true,
  },
};
