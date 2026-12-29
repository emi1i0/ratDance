// Personajes. Valores placeholder hasta que se definan los reales.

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
}

export type CharacterId = "cook" | "bouncer" | "dj";

export const DEFAULT_CHARACTER: CharacterId = "cook";

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  cook: {
    name: "Cocinero",
    text: "100 de vida",
    legend: "Le coparon la cocina. No piensa ceder la pista.",
    pitch: "Parejo en todo. Como el arroz.",
    accessory: "chefHat",
    price: 0,
    maxHealth: 100,
    fireRate: 1,
  },
  bouncer: {
    name: "Patovica",
    text: "160 de vida, -15% de cadencia",
    legend: "Sin pulsera no entra nadie. Ni las ratas.",
    pitch: "Aguanta como una heladera. Y se mueve parecido.",
    accessory: "shades",
    price: 200,
    maxHealth: 160,
    fireRate: 0.85,
  },
  dj: {
    name: "DJ",
    text: "70 de vida, +25% de cadencia",
    legend: "Nunca pasó el tema que le pediste.",
    pitch: "Dispara al palo. Pero un mordisco y se corta la fiesta.",
    accessory: "headphones",
    price: 200,
    maxHealth: 70,
    fireRate: 1.25,
  },
};
