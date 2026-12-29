export type Listener<T> = (state: T) => void;

/** Estado observável mínimo: a UI e a persistência assinam; o gameplay atualiza. */
export class Store<T> {
  private readonly listeners = new Set<Listener<T>>();

  constructor(private state: T) {}

  get(): T {
    return this.state;
  }

  update(recipe: (state: T) => T): void {
    const next = recipe(this.state);
    if (next === this.state) return;
    this.state = next;
    for (const listener of this.listeners) listener(next);
  }

  subscribe(listener: Listener<T>): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }
}
