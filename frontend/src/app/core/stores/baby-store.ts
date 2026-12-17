import { Injectable, computed, inject } from '@angular/core';
import { Clock } from '../clock';
import { I18n } from '../i18n';
import { BabyProfile } from '../models';
import { documentSignal } from '../document-signal';
import { ageLabel } from '../time';

@Injectable({ providedIn: 'root' })
export class BabyStore {
  private readonly clock = inject(Clock);
  private readonly i18n = inject(I18n);

  readonly profile = documentSignal<BabyProfile>('baby', { name: '', birthDate: '', parentName: '' });

  readonly displayName = computed(() => this.profile().name.trim() || this.i18n.t('Your little one'));
  readonly age = computed(() => {
    const dob = this.profile().birthDate;
    return dob ? ageLabel(dob, this.clock.now(), this.i18n.t) : '';
  });

  update(changes: Partial<BabyProfile>): void {
    this.profile.update(p => ({ ...p, ...changes }));
  }
}
