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
  template: `
    <lh-page-header [title]="'Medication' | t" [subtitle]="'Schedules, reminders and today’s doses' | t">
      <button class="btn btn--primary" type="button" (click)="showForm.set(!showForm())">
        {{ (showForm() ? 'Close' : '+ Add medication') | t }}
      </button>
    </lh-page-header>

    <lh-reminder-permission />

    <div class="stats">
      <lh-stat [label]="'Given today' | t" [value]="store.givenToday() + ' / ' + store.dueToday()" tone="good" />
      <lh-stat
        [label]="'Overdue' | t"
        [value]="store.overdueCount()"
        [tone]="store.overdueCount() ? 'warn' : 'default'"
      />
    </div>

    @if (showForm()) {
      <form ngNoForm class="card form" (submit)="save($event)">
        <label class="field">{{ 'Name' | t }}
          <input [(ngModel)]="form.f.name" [placeholder]="'Medication name' | t" required />
        </label>
        <label class="field">{{ 'Dose' | t }}
          <input [(ngModel)]="form.f.dose" [placeholder]="'e.g. 0.5 ml' | t" />
        </label>
        <label class="field">{{ 'Start date' | t }}
          <input type="date" [(ngModel)]="form.f.startDate" />
        </label>
        <label class="field">{{ 'End date (optional)' | t }}
          <input type="date" [(ngModel)]="form.f.endDate" />
        </label>
        <div class="field">
          {{ 'Times per day' | t }}
          <div class="actions">
            <input type="time" [(ngModel)]="newTime" style="width: auto" [attr.aria-label]="'Dose time' | t" />
            <button class="btn" type="button" (click)="addTime()">{{ 'Add' | t }}</button>
          </div>
          <div class="actions">
            @for (t of times(); track t) {
              <button class="chip chip--primary" type="button" (click)="removeTime(t)" [attr.aria-label]="'Remove {time}' | t: { time: t }">
                {{ t }} ✕
              </button>
            }
          </div>
        </div>
        <label class="field field--wide">{{ 'Note' | t }}
          <input [(ngModel)]="form.f.note" [placeholder]="'e.g. give with a feed' | t" />
        </label>
        <button class="btn btn--primary" type="submit" [disabled]="!canSave()">{{ 'Save medication' | t }}</button>
      </form>
    }

    <h2 class="section-title">{{ 'Today' | t }}</h2>
    <ul class="list">
      @for (d of store.todayDoses(); track d.key) {
        <li class="list__item" [class.is-done]="d.state === 'given' || d.state === 'skipped'">
          <time class="when">{{ d.slot | lhDate: 'HH:mm' }}</time>
          <div class="list__main">
            <strong>{{ d.med.name }}</strong>
            <span class="muted">{{ d.med.dose }}{{ d.med.note ? ' · ' + d.med.note : '' }}</span>
          </div>
          <span class="chip" [class]="stateClass(d)">{{ d.state | t }}</span>
          @if (d.state === 'given' || d.state === 'skipped') {
            <button class="btn btn--ghost" type="button" (click)="store.undo(d)">{{ 'Undo' | t }}</button>
          } @else {
            <button class="btn btn--primary" type="button" (click)="store.mark(d, 'given')">{{ 'Given' | t }}</button>
            <button class="btn btn--ghost" type="button" (click)="store.mark(d, 'skipped')">{{ 'Skip' | t }}</button>
          }
        </li>
      } @empty {
        <li class="empty">{{ 'No doses scheduled today.' | t }}</li>
      }
    </ul>

    <h2 class="section-title" style="margin-top: 28px">{{ 'All medication' | t }}</h2>
    <ul class="list">
      @for (m of store.all(); track m.id) {
        <li class="list__item" [class.is-done]="!m.active">
          <div class="list__main">
            <strong>{{ m.name }}</strong>
            <span class="muted">{{ m.dose }} · {{ m.times.join(', ') || ('no times set' | t) }}</span>
          </div>
          <label class="toggle" style="margin: 0">
            <input type="checkbox" [ngModel]="m.active" (ngModelChange)="store.toggleActive(m.id)" />
            {{ 'Active' | t }}
          </label>
          <button class="btn btn--ghost" type="button" (click)="store.removeMedication(m.id)" [attr.aria-label]="'Delete medication' | t">✕</button>
        </li>
      } @empty {
        <li class="empty">{{ 'No medication added yet.' | t }}</li>
      }
    </ul>
  `,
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
