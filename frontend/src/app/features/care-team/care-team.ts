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
  templateUrl: './care-team.html',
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
