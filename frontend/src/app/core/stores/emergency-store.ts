import { Injectable, computed } from '@angular/core';
import { EmergencyProfile } from '../models';
import { documentSignal } from '../document-signal';

const EMPTY: EmergencyProfile = {
  diagnosis: '',
  allergies: '',
  erInstructions: '',
  hospital: '',
  contactName: '',
  contactPhone: '',
  bloodType: '',
};

/**
 * The emergency card is one denormalised object on purpose: it must render
 * instantly and offline, independent of every other store.
 */
@Injectable({ providedIn: 'root' })
export class EmergencyStore {
  readonly profile = documentSignal<EmergencyProfile>('emergency', EMPTY);

  readonly allergyList = computed(() =>
    this.profile()
      .allergies.split(',')
      .map(a => a.trim())
      .filter(Boolean),
  );

  readonly isEmpty = computed(() => !this.profile().diagnosis && !this.profile().erInstructions);

  save(profile: EmergencyProfile): void {
    this.profile.set(profile);
  }
}
