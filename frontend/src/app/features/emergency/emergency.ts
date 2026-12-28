import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { EmergencyProfile } from '../../core/models';
import { BabyStore } from '../../core/stores/baby-store';
import { CareTeamStore } from '../../core/stores/care-team-store';
import { EmergencyStore } from '../../core/stores/emergency-store';
import { MedicationStore } from '../../core/stores/medication-store';
import { TPipe } from '../../shared/i18n-pipes';

/**
 * Built for a stressful moment: one screen, very large type, high contrast,
 * every action one tap away. Editing lives behind a separate button so the
 * default view is read-only and instantly scannable.
 */
@Component({
  selector: 'lh-emergency',
  imports: [FormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './emergency.html',
  styleUrl: './emergency.scss',
})
export class Emergency {
  protected readonly store = inject(EmergencyStore);
  protected readonly baby = inject(BabyStore);
  private readonly careTeam = inject(CareTeamStore);
  private readonly medication = inject(MedicationStore);

  protected readonly editing = signal(false);
  protected readonly p = this.store.profile;
  protected readonly meds = this.medication.active;
  protected readonly primary = computed(() => this.careTeam.primary());

  protected readonly form = formModel<EmergencyProfile>(() => this.store.profile());

  protected startEdit(): void {
    this.form.reset(this.store.profile());
    this.editing.set(true);
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.store.save(this.form.value());
    this.editing.set(false);
  }

  protected print(): void {
    window.print();
  }
}
