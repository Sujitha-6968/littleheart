import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { Appointment } from '../../core/models';
import { AppointmentStore } from '../../core/stores/appointment-store';
import { CareTeamStore } from '../../core/stores/care-team-store';
import { QuestionStore } from '../../core/stores/question-store';
import { toLocalInput } from '../../core/time';
import { VisitSummary } from '../../core/visit-summary';
import { PageHeader } from '../../shared/page-header';
import { ReminderPermission } from '../../shared/reminder-permission';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Omit<Appointment, 'id' | 'done'>;

@Component({
  selector: 'lh-appointments',
  imports: [FormsModule, LhDatePipe, PageHeader, ReminderPermission, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appointments.html',
})
export class Appointments {
  protected readonly store = inject(AppointmentStore);
  protected readonly careTeam = inject(CareTeamStore);
  protected readonly summary = inject(VisitSummary);
  private readonly questions = inject(QuestionStore);

  protected readonly showForm = signal(false);
  protected readonly openQuestions = this.questions.openCount;

  protected readonly reminderOptions = [
    { value: 0, label: 'At start time' },
    { value: 15, label: '15 minutes before' },
    { value: 30, label: '30 minutes before' },
    { value: 60, label: '1 hour before' },
    { value: 120, label: '2 hours before' },
    { value: 1440, label: '1 day before' },
  ];

  protected readonly form = formModel<Draft>(() => ({
    title: '',
    provider: '',
    kind: 'doctor',
    dateTime: toLocalInput(),
    location: '',
    notes: '',
    remindMinutesBefore: 60,
  }));

  protected readonly canSave = computed(() => !!this.form.value().title.trim() && !!this.form.value().dateTime);

  protected save(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) return;
    const value = this.form.value();
    this.store.add({ ...value, title: value.title.trim(), provider: value.provider.trim(), done: false });
    this.form.reset();
    this.showForm.set(false);
  }
}
