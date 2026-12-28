import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { I18n } from '../../core/i18n';
import { Milestone } from '../../core/models';
import { BabyStore } from '../../core/stores/baby-store';
import { MilestoneStore } from '../../core/stores/milestone-store';
import { ageLabel, toDateInput, toMs } from '../../core/time';
import { PageHeader } from '../../shared/page-header';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Omit<Milestone, 'id'>;

const IDEAS = ['First smile', 'Holds head up', 'First laugh', 'Rolls over', 'Sleeps through the night', 'First solid food'];

@Component({
  selector: 'lh-milestones',
  imports: [FormsModule, LhDatePipe, PageHeader, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './milestones.html',
  styleUrl: './milestones.scss',
})
export class Milestones {
  protected readonly store = inject(MilestoneStore);
  private readonly baby = inject(BabyStore);
  private readonly i18n = inject(I18n);

  protected readonly ideas = IDEAS;
  protected readonly form = formModel<Draft>(() => ({
    title: '',
    date: toDateInput(),
    category: 'social',
    note: '',
  }));

  private readonly birthDate = computed(() => this.baby.profile().birthDate);

  protected ageAt(date: string): string {
    const dob = this.birthDate();
    return dob ? ageLabel(dob, toMs(date), this.i18n.t) : '';
  }

  protected pick(idea: string): void {
    this.form.f.title.set(this.i18n.t(idea));
  }

  protected add(event: Event): void {
    event.preventDefault();
    if (!this.form.value().title.trim()) return;
    this.store.add({ ...this.form.value(), title: this.form.value().title.trim() });
    this.form.reset();
  }
}
