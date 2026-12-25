import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { Contact } from '../../core/models';
import { AppointmentStore } from '../../core/stores/appointment-store';
import { CareTeamStore } from '../../core/stores/care-team-store';
import { PageHeader } from '../../shared/page-header';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Omit<Contact, 'id' | 'primary'>;

@Component({
  selector: 'lh-care-team',
  imports: [FormsModule, LhDatePipe, PageHeader, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <lh-page-header [title]="'Care team' | t" [subtitle]="'Everyone involved in your baby’s care, with the next visit for each' | t" />

    <form ngNoForm class="card form" (submit)="add($event)">
      <label class="field">{{ 'Name' | t }}
        <input [(ngModel)]="form.f.name" [placeholder]="'Dr. Weber' | t" required />
      </label>
      <label class="field">{{ 'Role' | t }}
        <input [(ngModel)]="form.f.role" [placeholder]="'Paediatric cardiologist' | t" required />
      </label>
      <label class="field">{{ 'Clinic' | t }}
        <input [(ngModel)]="form.f.clinic" />
      </label>
      <label class="field">{{ 'Phone' | t }}
        <input type="tel" [(ngModel)]="form.f.phone" />
      </label>
      <label class="field">{{ 'Email' | t }}
        <input type="email" [(ngModel)]="form.f.email" />
      </label>
      <button class="btn btn--primary" type="submit" [disabled]="!canAdd()">{{ 'Add contact' | t }}</button>
    </form>

    <div class="grid">
      @for (c of store.all(); track c.id) {
        @let next = nextFor(c.name);
        <article class="card">
          <h2 class="section-title">
            {{ c.name }}
            @if (c.primary) {
              <span class="chip chip--primary">{{ 'Primary' | t }}</span>
            }
          </h2>
          <p>{{ c.role }}</p>
          @if (c.clinic) {
            <p class="muted">{{ c.clinic }}</p>
          }
          <p style="margin-top: 10px">
            @if (next) {
              <span class="chip chip--good">{{ 'Next:' | t }} {{ next.title }} · {{ next.dateTime | lhDate: 'EEE d MMM, HH:mm' }}</span>
            } @else {
              <span class="chip">{{ 'No upcoming visit' | t }}</span>
            }
          </p>
          <div class="actions" style="margin-top: 14px">
            @if (c.phone) {
              <a class="btn" [href]="'tel:' + c.phone">📞 {{ 'Call' | t }}</a>
            }
            @if (c.email) {
              <a class="btn" [href]="'mailto:' + c.email">✉️ {{ 'Email' | t }}</a>
            }
            <button class="btn btn--ghost" type="button" (click)="store.togglePrimary(c.id)">
              {{ (c.primary ? 'Unset primary' : 'Make primary') | t }}
            </button>
            <button class="btn btn--ghost" type="button" (click)="store.remove(c.id)" [attr.aria-label]="'Remove contact' | t">✕</button>
          </div>
        </article>
      } @empty {
        <p class="empty">{{ 'No contacts yet.' | t }}</p>
      }
    </div>
  `,
})
export class CareTeam {
  protected readonly store = inject(CareTeamStore);
  private readonly appointments = inject(AppointmentStore);

  protected readonly form = formModel<Draft>(() => ({ name: '', role: '', clinic: '', phone: '', email: '' }));
  protected readonly canAdd = computed(() => !!this.form.value().name.trim() && !!this.form.value().role.trim());

  protected nextFor(name: string) {
    const wanted = name.trim().toLowerCase();
    return this.appointments.upcoming().find(a => a.provider.trim().toLowerCase() === wanted) ?? null;
  }

  protected add(event: Event): void {
    event.preventDefault();
    if (!this.canAdd()) return;
    this.store.add({ ...this.form.value(), primary: this.store.all().length === 0 });
    this.form.reset();
  }
}
