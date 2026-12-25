import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { QuestionCategory } from '../../core/models';
import { QuestionStore } from '../../core/stores/question-store';
import { PageHeader } from '../../shared/page-header';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Filter = 'open' | 'asked' | 'all';

@Component({
  selector: 'lh-questions',
  imports: [FormsModule, LhDatePipe, PageHeader, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <lh-page-header
      [title]="'Questions for the doctor' | t"
      [subtitle]="'Write them down when you think of them, tick them off during the visit' | t"
    />

    <form ngNoForm class="card form" (submit)="add($event)">
      <label class="field field--wide">{{ 'Your question' | t }}
        <input [(ngModel)]="form.f.text" [placeholder]="'What would you like to ask?' | t" />
      </label>
      <label class="field">{{ 'Topic' | t }}
        <select [(ngModel)]="form.f.category">
          @for (c of categories; track c) {
            <option [value]="c">{{ c | t }}</option>
          }
        </select>
      </label>
      <button class="btn btn--primary" type="submit" [disabled]="!form.value().text.trim()">{{ 'Add question' | t }}</button>
    </form>

    <div class="tabs" role="tablist">
      @for (f of filters; track f) {
        <button
          class="tab"
          type="button"
          role="tab"
          [class.active]="filter() === f"
          [attr.aria-selected]="filter() === f"
          (click)="filter.set(f)"
        >
          {{ f | t }}
        </button>
      }
    </div>

    <ul class="list">
      @for (q of visible(); track q.id) {
        <li class="list__item" [class.is-done]="q.status === 'asked'">
          <label class="toggle" style="margin: 0">
            <input
              type="checkbox"
              [ngModel]="q.status === 'asked'"
              (ngModelChange)="store.patch(q.id, { status: $event ? 'asked' : 'open' })"
              [attr.aria-label]="'Mark as asked: {text}' | t: { text: q.text }"
            />
          </label>
          <div class="list__main">
            <strong>{{ q.text }}</strong>
            <span class="muted">{{ q.category | t }} · {{ 'added' | t }} {{ q.createdAt | lhDate: 'd MMM' }}</span>
          </div>
          <button class="btn btn--ghost" type="button" (click)="store.remove(q.id)" [attr.aria-label]="'Delete question' | t">✕</button>
          @if (q.status === 'asked') {
            <input
              class="list__extra"
              [placeholder]="'Answer / what the doctor said' | t"
              [ngModel]="q.answer"
              (ngModelChange)="store.patch(q.id, { answer: $event })"
            />
          }
        </li>
      } @empty {
        <li class="empty">{{ 'Nothing here.' | t }}</li>
      }
    </ul>
  `,
})
export class Questions {
  protected readonly store = inject(QuestionStore);

  protected readonly categories: QuestionCategory[] = ['cardiology', 'feeding', 'growth', 'medication', 'general'];
  protected readonly filters: Filter[] = ['open', 'asked', 'all'];
  protected readonly filter = signal<Filter>('open');

  protected readonly form = formModel<{ text: string; category: QuestionCategory }>(() => ({
    text: '',
    category: 'cardiology',
  }));

  protected readonly visible = computed(() => {
    const filter = this.filter();
    return this.store.all().filter(q => filter === 'all' || q.status === filter);
  });

  protected add(event: Event): void {
    event.preventDefault();
    const { text, category } = this.form.value();
    if (!text.trim()) return;
    this.store.add(text.trim(), category);
    this.form.reset();
  }
}
