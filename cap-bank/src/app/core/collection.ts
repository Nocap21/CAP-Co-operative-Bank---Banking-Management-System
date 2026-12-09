import { Signal, WritableSignal, signal } from '@angular/core';

/**
 * A small signal-backed collection persisted to localStorage.
 * Swap this for HttpClient calls when a real API exists.
 */
export class Collection<T extends { id: string }> {
  private readonly state: WritableSignal<T[]>;
  readonly items: Signal<T[]>;

  constructor(
    private readonly key: string,
    seed: T[] = [],
  ) {
    this.state = signal<T[]>(this.load(seed));
    this.items = this.state.asReadonly();
  }

  add(item: T): T {
    this.state.update((l) => [...l, item]);
    this.persist();
    return item;
  }

  update(id: string, patch: Partial<T>): void {
    this.state.update((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    this.persist();
  }

  remove(id: string): void {
    this.state.update((l) => l.filter((x) => x.id !== id));
    this.persist();
  }

  get(id: string | null | undefined): T | undefined {
    return id ? this.state().find((x) => x.id === id) : undefined;
  }

  private load(seed: T[]): T[] {
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) return JSON.parse(raw) as T[];
    } catch {
      /* ignore */
    }
    return seed;
  }

  private persist(): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.state()));
    } catch {
      /* storage unavailable */
    }
  }
}
