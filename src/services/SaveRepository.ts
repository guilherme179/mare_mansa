import type { SaveData } from '../../shared/save';

/** Assíncrono de propósito: uma implementação HTTP entra sem mudar quem consome. */
export interface SaveRepository {
  load(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
}
