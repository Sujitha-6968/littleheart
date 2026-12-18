import { Injectable, computed, inject } from '@angular/core';
import { Clock } from '../clock';
import { Collection } from '../collection';
import { DoseLog, DoseStatus, Medication } from '../models';
import { MINUTE, atTime, toDateInput } from '../time';

export type DoseState = 'pending' | 'overdue' | DoseStatus;

export interface Dose {
  key: string;
  med: Medication;
  slot: number;
  state: DoseState;
  logId: string | null;
}

@Injectable({ providedIn: 'root' })
export class MedicationStore {
  private readonly meds = new Collection<Medication>('medications');
  private readonly logs = new Collection<DoseLog>('dose-logs');
  private readonly clock = inject(Clock);

  readonly all = this.meds.items;

  /** Medications that apply today (switched on and inside their date range). */
  readonly active = computed(() => {
    const today = toDateInput(new Date(this.clock.today()));
    return this.meds
      .items()
      .filter(m => m.active && m.startDate <= today && (!m.endDate || m.endDate >= today));
  });

  /** Every scheduled dose for today with its live state. */
  readonly todayDoses = computed<Dose[]>(() => {
    const day = this.clock.today();
    const now = this.clock.now();
    const logs = this.logs.items();

    return this.active()
      .flatMap(med =>
        med.times.map(time => {
          const slot = atTime(day, time);
          const log = logs.find(l => l.medicationId === med.id && l.slot === slot);
          const state: DoseState = log ? log.status : slot + 30 * MINUTE < now ? 'overdue' : 'pending';
          return { key: `${med.id}@${slot}`, med, slot, state, logId: log?.id ?? null };
        }),
      )
      .sort((a, b) => a.slot - b.slot);
  });

  readonly dueToday = computed(() => this.todayDoses().length);
  readonly givenToday = computed(() => this.todayDoses().filter(d => d.state === 'given').length);
  readonly overdueCount = computed(() => this.todayDoses().filter(d => d.state === 'overdue').length);

  addMedication(draft: Omit<Medication, 'id'>): void {
    this.meds.add(draft);
  }

  toggleActive(id: string): void {
    const current = this.meds.items().find(m => m.id === id);
    if (current) this.meds.patch(id, { active: !current.active });
  }

  removeMedication(id: string): void {
    this.meds.remove(id);
  }

  mark(dose: Dose, status: DoseStatus): void {
    const changes = { status, takenAt: Date.now() };
    if (dose.logId) this.logs.patch(dose.logId, changes);
    else this.logs.add({ medicationId: dose.med.id, slot: dose.slot, ...changes });
  }

  undo(dose: Dose): void {
    if (dose.logId) this.logs.remove(dose.logId);
  }
}
