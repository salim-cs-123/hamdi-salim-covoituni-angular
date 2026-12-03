import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  text: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly messages = signal<Toast[]>([]);
  private nextId = 1;

  show(text: string, durationMs = 4000): void {
    const id = this.nextId++;
    this.messages.update((list) => [...list, { id, text }]);
    setTimeout(() => this.messages.update((list) => list.filter((t) => t.id !== id)), durationMs);
  }
}
