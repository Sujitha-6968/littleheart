import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { Medication } from '../../core/models';
import { Dose, MedicationStore } from '../../core/stores/medication-store';
import { toDateInput } from '../../core/time';
import { PageHeader } from '../../shared/page-header';
import { ReminderPermission } from '../../shared/reminder-permission';
import { StatCard } from '../../shared/stat-card';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Omit<Medication, 'id' | 'times' | 'active'>;

@Component({
  selector: 'lh-medication',
  imports: [FormsModule, LhDatePipe, PageHeader, StatCard, ReminderPermission, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './medication.html',
})
export class MedicationPage {
  protected readonly store = inject(MedicationStore);

  protected readonly showForm = signal(false);
  protected readonly times = signal<string[]>([]);
  protected readonly newTime = signal('08:00');

  protected readonly form = formModel<Draft>(() => ({
    name: '',
    dose: '',
    startDate: toDateInput(),
    endDate: '',
    note: '',
  }));

  protected readonly canSave = computed(() => !!this.form.value().name.trim() && this.times().length > 0);

  protected addTime(): void {
    const time = this.newTime();
    if (!time) return;
    this.times.update(list => (list.includes(time) ? list : [...list, time].sort()));
  }

  protected removeTime(time: string): void {
    this.times.update(list => list.filter(t => t !== time));
  }

  protected stateClass(dose: Dose): string {
    switch (dose.state) {
      case 'given':
        return 'chip chip--good';
      case 'overdue':
        return 'chip chip--warn';
      default:
        return 'chip';
    }
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) return;
    this.store.addMedication({
      ...this.form.value(),
      name: this.form.value().name.trim(),
      times: this.times(),
      active: true,
    });
    this.form.reset();
    this.times.set([]);
    this.showForm.set(false);
  }
}
