import { Injectable, inject } from '@angular/core';
import { I18n } from './i18n';
import { EPISODE_LABELS } from './labels';
import { PrintService } from './print-service';
import { AppointmentStore } from './stores/appointment-store';
import { BabyStore } from './stores/baby-store';
import { EpisodeStore } from './stores/episode-store';
import { MedicationStore } from './stores/medication-store';
import { QuestionStore } from './stores/question-store';
import { VitalsStore } from './stores/vitals-store';

/**
 * Builds the one-page summary a parent brings to a visit: latest vitals,
 * medication, open questions and recent episodes – the "export to PDF" feature.
 * Everything is written in the active UI language.
 */
@Injectable({ providedIn: 'root' })
export class VisitSummary {
  private readonly i18n = inject(I18n);
  private readonly printer = inject(PrintService);
  private readonly baby = inject(BabyStore);
  private readonly appointments = inject(AppointmentStore);
  private readonly vitals = inject(VitalsStore);
  private readonly medication = inject(MedicationStore);
  private readonly questions = inject(QuestionStore);
  private readonly episodes = inject(EpisodeStore);

  private when(value: string | number): string {
    return new Date(value).toLocaleString(this.i18n.locale(), { dateStyle: 'medium', timeStyle: 'short' });
  }

  print(): void {
    const t = this.i18n.t;
    const { name } = this.baby.profile();
    const latest = this.vitals.latest();

    const vitalLines: string[] = [];
    if (latest) {
      vitalLines.push(t('Measured {when}', { when: this.when(latest.at) }));
      if (latest.weightKg !== null) vitalLines.push(`${t('Weight')}: ${this.i18n.num(latest.weightKg)} kg`);
      if (latest.heightCm !== null) vitalLines.push(`${t('Height')}: ${this.i18n.num(latest.heightCm, '1.0-1')} cm`);
      if (latest.spo2 !== null) vitalLines.push(`${t('SpO₂')}: ${latest.spo2} %`);
      if (latest.heartRate !== null) vitalLines.push(`${t('Heart rate')}: ${latest.heartRate} bpm`);
      if (latest.systolic !== null && latest.diastolic !== null) {
        vitalLines.push(`${t('Blood pressure')}: ${latest.systolic}/${latest.diastolic}`);
      }
    }

    this.printer.open(name ? t('Visit summary – {name}', { name }) : t('Visit summary'), [
      { heading: t('Latest vitals'), lines: vitalLines },
      {
        heading: t('Active medication'),
        headers: [t('Medication'), t('Dose'), t('Times')],
        rows: this.medication.active().map(m => [m.name, m.dose, m.times.join(', ')]),
      },
      {
        heading: t('Questions for the doctor'),
        lines: this.questions.open().map(q => `[${t(q.category)}] ${q.text}`),
      },
      {
        heading: t('Episodes in the last 7 days'),
        headers: [t('When'), t('Type'), t('Severity'), t('SpO₂'), t('Notes')],
        rows: this.episodes
          .last7Days()
          .map(e => [
            this.when(e.startedAt),
            t(EPISODE_LABELS[e.type]),
            t(e.severity),
            e.spo2 === null ? '' : String(e.spo2),
            e.note,
          ]),
      },
      {
        heading: t('Upcoming appointments'),
        headers: [t('When'), t('Title'), t('With'), t('Where')],
        rows: this.appointments
          .upcoming()
          .map(a => [this.when(a.dateTime), a.title, a.provider, a.location]),
      },
    ]);
  }

  exportAppointments(): void {
    const t = this.i18n.t;
    this.printer.open(t('Appointments'), [
      {
        heading: t('All appointments'),
        headers: [t('When'), t('Title'), t('With'), t('Type'), t('Where'), t('Notes')],
        rows: this.appointments
          .all()
          .map(a => [this.when(a.dateTime), a.title, a.provider, t(a.kind), a.location, a.notes]),
      },
    ]);
  }
}
