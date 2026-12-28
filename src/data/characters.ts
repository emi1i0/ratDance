// Personajes. Valores placeholder hasta que se definan los reales.

export interface CharacterDef {
  name: string;
  maxHealth: number;
}

export type CharacterId = "placeholder";

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  placeholder: { name: "Placeholder", maxHealth: 100 },
};
