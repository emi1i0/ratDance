// Armas. Valores placeholder hasta que se definan las reales.

export interface WeaponDef {
  name: string;
  damage: number; // vida que saca cada impacto (misma unidad que RatType.health)
  fireRate: number; // disparos por segundo con el botón apretado
  projectiles: number; // proyectiles por disparo (más de uno sale en abanico)
  projectileSpeed: number; // unidades por segundo
  projectileLifetime: number; // segundos
  projectileDiameter: number;
}

export type WeaponId = "placeholder";

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  placeholder: {
    name: "Placeholder",
    damage: 10,
    fireRate: 5,
    projectiles: 1,
    projectileSpeed: 30,
    projectileLifetime: 2,
    projectileDiameter: 0.15,
  },
};
