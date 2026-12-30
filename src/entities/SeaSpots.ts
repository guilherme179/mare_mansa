import { Group } from 'three';
import type { FarSeaId } from '../config/seaSpots';
import type { Entity } from './Entity';

export interface SeaSpotsEntity extends Entity {
  /** Mostra o cenário de um mar distante; null esconde todos. Só um é montado e desenhado por vez. */
  show(id: FarSeaId | null): void;
}

/** Cenários de pesca longe da ilha: recife, águas profundas, mar aberto e Ilha do Sossego. */
export function createSeaSpots(): SeaSpotsEntity {
  const group = new Group();
  group.name = 'sea-spots';
  return { object: group, show() {} };
}
