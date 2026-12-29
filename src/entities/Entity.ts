import type { Object3D } from 'three';

/** Qualquer coisa que existe na cena e, opcionalmente, anima. */
export interface Entity {
  object: Object3D;
  update?(deltaSeconds: number, elapsedSeconds: number): void;
}
