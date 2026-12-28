// Personajes. Valores placeholder hasta que se definan los reales.

export interface CharacterDef {
  name: string;
  text: string; // descripción corta para la tienda
  price: number; // en queso; 0 = disponible desde el principio
  maxHealth: number;
  fireRate: number; // multiplica la cadencia del arma (1 = igual)
}

export type CharacterId = "cook" | "bouncer" | "dj";

export const DEFAULT_CHARACTER: CharacterId = "cook";

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  cook: { name: "Cocinero", text: "100 de vida", price: 0, maxHealth: 100, fireRate: 1 },
  bouncer: { name: "Patovica", text: "160 de vida, -15% de cadencia", price: 200, maxHealth: 160, fireRate: 0.85 },
  dj: { name: "DJ", text: "70 de vida, +25% de cadencia", price: 200, maxHealth: 70, fireRate: 1.25 },
};
