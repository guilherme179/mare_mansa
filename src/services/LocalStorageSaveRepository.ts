import type { SaveData } from '../../shared/save';
import { migrateSave } from './migrate';
import type { SaveRepository } from './SaveRepository';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export class LocalStorageSaveRepository implements SaveRepository {
  constructor(
    private readonly key: string,
    private readonly storage: () => StorageLike = () => window.localStorage,
  ) {}

  async load(): Promise<SaveData | null> {
    try {
      const raw = this.storage().getItem(this.key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      return migrateSave(parsed);
    } catch {
      return null; // armazenamento bloqueado ou JSON corrompido
    }
  }

  async save(data: SaveData): Promise<void> {
    try {
      this.storage().setItem(this.key, JSON.stringify(data));
    } catch (error) {
      console.warn('Não foi possível salvar o progresso.', error);
    }
  }
}
