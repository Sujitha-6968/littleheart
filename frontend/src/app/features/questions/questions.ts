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
  templateUrl: './questions.html',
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
