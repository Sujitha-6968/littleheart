import { Injectable, computed } from '@angular/core';
import { Collection } from '../collection';
import { DoctorQuestion } from '../models';

@Injectable({ providedIn: 'root' })
export class QuestionStore {
  private readonly col = new Collection<DoctorQuestion>('questions');

  readonly all = computed(() => [...this.col.items()].sort((a, b) => b.createdAt - a.createdAt));
  readonly open = computed(() => this.all().filter(q => q.status === 'open'));
  readonly openCount = computed(() => this.open().length);

  add(text: string, category: DoctorQuestion['category']): void {
    this.col.add({ text, category, createdAt: Date.now(), status: 'open', answer: '' });
  }

  patch(id: string, changes: Partial<DoctorQuestion>): void {
    this.col.patch(id, changes);
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
