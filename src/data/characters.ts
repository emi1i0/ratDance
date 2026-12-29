// Personajes: vida, cadencia y una pasiva cada uno.

import type { AccessoryId } from "../scene/accessories";

export interface CharacterDef {
  name: string;
  text: string; // qué lo distingue, en pocas palabras
  legend: string; // la historia, para la armería
  pitch: string; // lo que dice la Rata Rambo al presentarlo
  accessory: AccessoryId; // lo que lleva puesto en la armería
  price: number; // en queso; 0 = disponible desde el principio
  maxHealth: number;
  fireRate: number; // multiplica la cadencia del arma (1 = igual)
  startingPerk?: boolean; // empieza con un perk al azar de nivel 1
  shove?: Shove; // cuando lo muerden, manda lejos a las que tiene encima
  streak?: { perKill: number; max: number }; // fracción de cadencia que suma cada muerte; una mordida la corta
}

export interface Shove {
  radius: number; // a las que estén más cerca que esto
  distance: number; // a cuánto del jugador caen
  cooldown: number; // segundos
}

export type CharacterId = "cook" | "bouncer" | "dj";

export const DEFAULT_CHARACTER: CharacterId = "cook";

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  cook: {
    name: "Cocinero",
    text: "100 de vida. Empieza con un perk al azar",
    legend: "Le coparon la cocina. No piensa ceder la pista.",
    pitch: "Siempre trae algo de la cocina. Nunca se sabe qué.",
    accessory: "chefHat",
    price: 0,
    maxHealth: 100,
    fireRate: 1,
    startingPerk: true,
  },
  bouncer: {
    name: "Patovica",
    text: "160 de vida, -10% de cadencia. Si lo muerden, las saca volando (cada 20 s)",
    legend: "Sin pulsera no entra nadie. Ni las ratas.",
    pitch: "Aguanta como una heladera. Y se mueve parecido.",
    accessory: "shades",
    price: 200,
    maxHealth: 160,
    fireRate: 0.9,
    shove: { radius: 4, distance: 9, cooldown: 20 },
  },
  dj: {
    name: "DJ",
    text: "70 de vida. +2% de cadencia por rata, hasta +50%. Si lo muerden, pierde la racha",
    legend: "Nunca pasó el tema que le pediste.",
    pitch: "Si agarra ritmo, no lo para nadie. Hasta que lo muerden.",
    accessory: "headphones",
    price: 200,
    maxHealth: 70,
    fireRate: 1,
    streak: { perKill: 0.02, max: 0.5 },
  },
};
