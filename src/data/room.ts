// Medidas de la alacena que comparten el escenario y las ratas. El jugador está en el centro (0,0).

export const ROOM_HALF = 24; // distancia del centro a cada pared
export const ROOM_HEIGHT = 24;

export const SHELF_DEPTH = 4;
export const SHELF_HEIGHTS = [8, 15.5];
export const SHELF_THICKNESS = 0.6;

export interface Hole {
  offset: number; // posición a lo largo de la pared (0 = centro)
  big: boolean; // las jefas solo entran por las grandes
}

// Ratoneras de cada una de las 4 paredes. Quedan a 24-27 unidades del jugador.
export const HOLES: Hole[] = [
  { offset: 0, big: true },
  { offset: -12, big: false },
  { offset: 12, big: false },
];
