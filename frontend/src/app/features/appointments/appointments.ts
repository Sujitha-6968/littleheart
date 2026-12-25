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
  template: `
    <lh-page-header [title]="'Appointments' | t" [subtitle]="'Doctors, Hebamme and therapy visits' | t">
      <button class="btn" type="button" (click)="summary.print()">{{ 'Visit summary (PDF)' | t }}</button>
      <button class="btn" type="button" (click)="summary.exportAppointments()">{{ 'Export list' | t }}</button>
      <button class="btn btn--primary" type="button" (click)="showForm.set(!showForm())">
        {{ (showForm() ? 'Close' : '+ New appointment') | t }}
      </button>
    </lh-page-header>

    <lh-reminder-permission />

    @if (openQuestions() > 0) {
      <div class="notice">
        <div>
          <strong>{{ (openQuestions() === 1 ? '1 open question for the doctor' : '{n} open questions for the doctor') | t: { n: openQuestions() } }}</strong>
          <span class="muted">{{ 'They are included in the visit summary PDF.' | t }}</span>
        </div>
      </div>
    }

    @if (showForm()) {
      <form ngNoForm class="card form" (submit)="save($event)">
        <label class="field">{{ 'Title' | t }}
          <input [(ngModel)]="form.f.title" [placeholder]="'Cardiology follow-up' | t" required />
        </label>
        <label class="field">{{ 'With' | t }}
          <input [(ngModel)]="form.f.provider" list="providers" [placeholder]="'Dr. / Hebamme name' | t" />
          <datalist id="providers">
            @for (c of careTeam.all(); track c.id) {
              <option [value]="c.name"></option>
            }
          </datalist>
        </label>
        <label class="field">{{ 'Type' | t }}
          <select [(ngModel)]="form.f.kind">
            <option value="doctor">{{ 'Doctor' | t }}</option>
            <option value="hebamme">{{ 'Hebamme' | t }}</option>
            <option value="therapy">{{ 'Therapy' | t }}</option>
            <option value="other">{{ 'Other' | t }}</option>
          </select>
        </label>
        <label class="field">{{ 'Date & time' | t }}
          <input type="datetime-local" [(ngModel)]="form.f.dateTime" required />
        </label>
        <label class="field">{{ 'Where' | t }}
          <input [(ngModel)]="form.f.location" [placeholder]="'Clinic, room, address' | t" />
        </label>
        <label class="field">{{ 'Remind me' | t }}
          <select [(ngModel)]="form.f.remindMinutesBefore">
            @for (o of reminderOptions; track o.value) {
              <option [ngValue]="o.value">{{ o.label | t }}</option>
            }
          </select>
        </label>
        <label class="field field--wide">{{ 'Notes' | t }}
          <textarea [(ngModel)]="form.f.notes" [placeholder]="'What to bring, what to ask…' | t"></textarea>
        </label>
        <button class="btn btn--primary" type="submit" [disabled]="!canSave()">{{ 'Save appointment' | t }}</button>
      </form>
    }

    <h2 class="section-title">{{ 'Upcoming' | t }}</h2>
    <ul class="list">
      @for (a of store.upcoming(); track a.id) {
        <li class="list__item">
          <div class="list__main">
            <strong>{{ a.title }}</strong>
            <span class="muted">{{ a.provider }}{{ a.location ? ' · ' + a.location : '' }}</span>
          </div>
          <span class="chip chip--primary">{{ a.kind | t }}</span>
          <div class="when">
            <time>{{ a.dateTime | lhDate: 'EEE d MMM' }}</time>
            <span class="muted">{{ a.dateTime | lhDate: 'HH:mm' }}</span>
          </div>
          <button class="btn btn--ghost" type="button" (click)="store.toggleDone(a.id)">{{ 'Mark done' | t }}</button>
          <button class="btn btn--ghost" type="button" (click)="store.remove(a.id)" [attr.aria-label]="'Delete appointment' | t">✕</button>
          @if (a.notes) {
            <p class="list__extra muted">{{ a.notes }}</p>
          }
        </li>
      } @empty {
        <li class="empty">{{ 'No upcoming appointments.' | t }}</li>
      }
    </ul>

    @if (store.past().length) {
      <h2 class="section-title" style="margin-top: 28px">{{ 'Past' | t }}</h2>
      <ul class="list">
        @for (a of store.past(); track a.id) {
          <li class="list__item is-done">
            <div class="list__main">
              <strong>{{ a.title }}</strong>
              <span class="muted">{{ a.provider }}</span>
            </div>
            <time class="muted">{{ a.dateTime | lhDate: 'd MMM y' }}</time>
            <button class="btn btn--ghost" type="button" (click)="store.toggleDone(a.id)">{{ 'Reopen' | t }}</button>
            <button class="btn btn--ghost" type="button" (click)="store.remove(a.id)" [attr.aria-label]="'Delete appointment' | t">✕</button>
          </li>
        }
      </ul>
    }
  `,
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
