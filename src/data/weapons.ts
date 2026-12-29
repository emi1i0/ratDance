// Armas. Valores placeholder hasta que se definan las reales.

import type { ProjectileId } from "../scene/projectileModels";
import type { WeaponModelId } from "../scene/weaponModels";

export interface WeaponDef {
  name: string;
  text: string; // qué hace, en pocas palabras
  legend: string; // la historia, para la armería
  pitch: string; // lo que dice la Rata Rambo al ofrecerla
  price: number; // en queso; 0 = disponible desde el principio
  damage: number; // vida que saca cada impacto (misma unidad que RatType.health)
  fireRate: number; // disparos por segundo con el botón apretado
  projectiles: number; // proyectiles por disparo (más de uno sale en abanico)
  spread: number; // radianes entre proyectiles vecinos del abanico (también con Salva de Boliche)
  projectileSpeed: number; // unidades por segundo
  projectileLifetime: number; // segundos
  gravity?: number; // si está, el tiro vuela en arco (unidades/s²)
  splash?: number; // radio de la explosión al pegar o tocar el piso; todas adentro reciben el daño entero
  returns?: number; // si está, atraviesa a las ratas, pega la vuelta a esta distancia y les pega de nuevo
  // Solo los dan los perks (ver PerkSystem.applyToWeapon):
  extraProjectiles?: number; // tiros de más, a los costados de los propios del arma
  extraDamage?: number; // daño de cada tiro de más
  critChance?: number; // probabilidad (0 a 1) de que un impacto sea crítico
  backEvery?: number; // cada cuántos segundos un tiro sale también hacia atrás (0 = nunca)
  pierce?: number; // a cuántas ratas más le pega un tiro que mata
  deathBlast?: { damage: number; radius: number }; // explosión de cada rata que muere
  projectile: ProjectileId; // cómo se ve lo que tira
  // Cómo se ve en la mano; sin esto no se ve. `muzzle` es la punta del caño relativa a la cámara.
  view?: {
    model: WeaponModelId;
    muzzle: [x: number, y: number, z: number];
    recoil: number;
    closer?: number; // cuánto más pegada al cuerpo que las demás
  };
}

export type WeaponId = "cheeseGun" | "crumbShotgun" | "toothpickCrossbow" | "toaster" | "vinyl";

export const DEFAULT_WEAPON: WeaponId = "cheeseGun";

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  cheeseGun: {
    name: "Lanzaqueso",
    text: "Rápida y pareja",
    legend: "Salió de una heladera rota. Todavía anda. Todavía huele.",
    pitch: "Con esta empecé yo. Nunca me falló. Bueno... una vez.",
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
    legend: "Pan de ayer, furia de hoy.",
    pitch: "De cerca no perdona. De lejos... son migas.",
    price: 150,
    damage: 10,
    fireRate: 2.2,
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
    legend: "Dos palitos, un elástico y mucho rencor.",
    pitch: "Un tiro, una rata. Respirá antes de soltar.",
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
  vinyl: {
    name: "Vinilo",
    text: "Atraviesa a las ratas y vuelve",
    legend: "Lado A: va. Lado B: vuelve.",
    pitch: "Este disco me lo rayaron en la guerra. Ahora raya él.",
    price: 350,
    damage: 20,
    fireRate: 1.6,
    projectiles: 1,
    spread: 0.12,
    projectileSpeed: 26,
    projectileLifetime: 4,
    returns: 23,
    projectile: "record",
    view: { model: "vinyl", muzzle: [0.33, -0.2, 1], recoil: 0.9 },
  },
  toaster: {
    name: "Tostadora",
    text: "2 tostadas en arco que explotan",
    legend: "Dos rebanadas, un solo destino.",
    pitch: "Apuntá alto y tapate los oídos. Salen calentitas.",
    price: 450,
    damage: 17,
    fireRate: 1.3,
    projectiles: 2,
    spread: 0.09,
    projectileSpeed: 28,
    projectileLifetime: 3,
    gravity: 9,
    splash: 2.5,
    projectile: "toast",
    view: { model: "toaster", muzzle: [0.33, -0.08, 0.95], recoil: 1.3 },
  },
};
