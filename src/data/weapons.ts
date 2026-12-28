// Armas. Valores placeholder hasta que se definan las reales.

import type { ProjectileId } from "../scene/projectileModels";
import type { WeaponModelId } from "../scene/weaponModels";

export interface WeaponDef {
  name: string;
  text: string; // descripción corta para la tienda
  price: number; // en queso; 0 = disponible desde el principio
  damage: number; // vida que saca cada impacto (misma unidad que RatType.health)
  fireRate: number; // disparos por segundo con el botón apretado
  projectiles: number; // proyectiles por disparo (más de uno sale en abanico)
  spread: number; // radianes entre proyectiles vecinos del abanico (también con Salva de Boliche)
  projectileSpeed: number; // unidades por segundo
  projectileLifetime: number; // segundos
  // Solo los dan los perks (ver PerkSystem.applyToWeapon):
  extraProjectiles?: number; // tiros de más, a los costados de los propios del arma
  extraDamage?: number; // daño de cada tiro de más
  critChance?: number; // probabilidad (0 a 1) de que un impacto sea crítico
  projectile: ProjectileId; // cómo se ve lo que tira
  // Cómo se ve en la mano; sin esto no se ve. `muzzle` es la punta del caño relativa a la cámara.
  view?: {
    model: WeaponModelId;
    muzzle: [x: number, y: number, z: number];
    recoil: number;
    closer?: number; // cuánto más pegada al cuerpo que las demás
  };
}

export type WeaponId = "cheeseGun" | "crumbShotgun" | "toothpickCrossbow";

export const DEFAULT_WEAPON: WeaponId = "cheeseGun";

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  cheeseGun: {
    name: "Lanzaqueso",
    text: "Rápida y pareja",
    price: 0,
    damage: 10,
    fireRate: 5,
    projectiles: 1,
    spread: 0.06,
    projectileSpeed: 30,
    projectileLifetime: 2,
    projectile: "cheese",
    view: { model: "cheeseGun", muzzle: [0.31, -0.32, 1.42], recoil: 1 },
  },
  crumbShotgun: {
    name: "Escopeta de Migas",
    text: "3 tiros en abanico, lenta",
    price: 150,
    damage: 10,
    fireRate: 2,
    projectiles: 3,
    spread: 0.09,
    projectileSpeed: 25,
    projectileLifetime: 2,
    projectile: "crumb",
    view: { model: "crumbShotgun", muzzle: [0.3, -0.31, 1.38], recoil: 1.7, closer: 0.17 },
  },
  toothpickCrossbow: {
    name: "Ballesta de Escarbadientes",
    text: "Mucho daño, muy lenta",
    price: 300,
    damage: 40,
    fireRate: 1.5,
    projectiles: 1,
    spread: 0.06,
    projectileSpeed: 60,
    projectileLifetime: 1,
    projectile: "toothpick",
    view: { model: "toothpickCrossbow", muzzle: [0.31, -0.24, 1.4], recoil: 1.2 },
  },
};
