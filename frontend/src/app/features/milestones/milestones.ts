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
  template: `
    <lh-page-header [title]="'Milestones' | t" [subtitle]="'The happy side of the log' | t" />

    <form ngNoForm class="card form" (submit)="add($event)">
      <label class="field">{{ 'What happened' | t }}
        <input [(ngModel)]="form.f.title" [placeholder]="'First smile' | t" required />
      </label>
      <label class="field">{{ 'Date' | t }}
        <input type="date" [(ngModel)]="form.f.date" />
      </label>
      <label class="field">{{ 'Category' | t }}
        <select [(ngModel)]="form.f.category">
          <option value="social">{{ 'Social' | t }}</option>
          <option value="motor">{{ 'Motor' | t }}</option>
          <option value="feeding">{{ 'Feeding' | t }}</option>
          <option value="other">{{ 'Other' | t }}</option>
        </select>
      </label>
      <label class="field">{{ 'Note' | t }}
        <input [(ngModel)]="form.f.note" />
      </label>
      <button class="btn btn--primary" type="submit" [disabled]="!form.value().title.trim()">{{ 'Add milestone' | t }}</button>
      <div class="field field--wide">
        {{ 'Ideas' | t }}
        <div class="actions">
          @for (idea of ideas; track idea) {
            <button class="chip" type="button" (click)="pick(idea)">{{ idea | t }}</button>
          }
        </div>
      </div>
    </form>

    <ol class="timeline">
      @for (m of store.timeline(); track m.id) {
        <li>
          <span class="dot" aria-hidden="true"></span>
          <div class="body">
            <strong>{{ m.title }}</strong>
            <span class="muted">
              {{ m.date | lhDate: 'd MMM y' }}@if (ageAt(m.date)) { · {{ '{age} old' | t: { age: ageAt(m.date) } }} }
            </span>
            @if (m.note) {
              <span>{{ m.note }}</span>
            }
          </div>
          <span class="chip">{{ m.category | t }}</span>
          <button class="btn btn--ghost" type="button" (click)="store.remove(m.id)" [attr.aria-label]="'Delete milestone' | t">✕</button>
        </li>
      } @empty {
        <li class="empty">{{ 'Your first milestone will show up here.' | t }}</li>
      }
    </ol>
  `,
  styles: `
    .timeline {
      list-style: none;
      margin: 0;
      padding: 0 0 0 14px;
      border-left: 2px solid var(--line);
      display: grid;
      gap: 18px;
    }
    .timeline li:not(.empty) {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      padding-left: 18px;
    }
    .dot {
      position: absolute;
      left: -22px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--primary);
      border: 3px solid var(--bg);
    }
    .body {
      flex: 1;
      display: grid;
      gap: 2px;
    }
  `,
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
