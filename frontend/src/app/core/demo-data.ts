import { Injectable, inject } from '@angular/core';
import { I18n } from './i18n';
import { AppointmentStore } from './stores/appointment-store';
import { BabyStore } from './stores/baby-store';
import { CareTeamStore } from './stores/care-team-store';
import { EmergencyStore } from './stores/emergency-store';
import { EpisodeStore } from './stores/episode-store';
import { FeedingStore } from './stores/feeding-store';
import { MedicationStore } from './stores/medication-store';
import { MilestoneStore } from './stores/milestone-store';
import { QuestionStore } from './stores/question-store';
import { ReportStore } from './stores/report-store';
import { VitalsStore } from './stores/vitals-store';
import { DAY, HOUR, addDays, toDateInput, toLocalInput } from './time';

/**
 * Seeds a clearly fictional profile so a recruiter opening the live demo sees
 * a populated app instead of empty screens. All values are made up.
 */
@Injectable({ providedIn: 'root' })
export class DemoData {
  private readonly i18n = inject(I18n);
  private readonly baby = inject(BabyStore);
  private readonly appointments = inject(AppointmentStore);
  private readonly careTeam = inject(CareTeamStore);
  private readonly feeding = inject(FeedingStore);
  private readonly medication = inject(MedicationStore);
  private readonly questions = inject(QuestionStore);
  private readonly vitals = inject(VitalsStore);
  private readonly episodes = inject(EpisodeStore);
  private readonly reports = inject(ReportStore);
  private readonly milestones = inject(MilestoneStore);
  private readonly emergency = inject(EmergencyStore);

  seed(): void {
    const t = this.i18n.t;
    const now = Date.now();
    const at = (days: number, hour: number, minute = 0): string => {
      const d = new Date(addDays(now, days));
      d.setHours(hour, minute, 0, 0);
      return toLocalInput(d);
    };
    const hoursAgo = (h: number): string => toLocalInput(new Date(now - h * HOUR));
    const birth = new Date(addDays(now, -70));

    this.baby.profile.set({ name: 'Mia', birthDate: toDateInput(birth), parentName: 'Sam' });

    this.careTeam.add({ name: 'Dr. Weber', role: t('Paediatric cardiologist'), clinic: 'Herzzentrum (demo)', phone: '+49 30 0000 1111', email: '', primary: true });
    this.careTeam.add({ name: 'Klara Hoffmann', role: 'Hebamme', clinic: '', phone: '+49 151 0000 2222', email: '', primary: false });

    this.appointments.add({ title: t('Cardiology follow-up'), provider: 'Dr. Weber', kind: 'doctor', dateTime: at(2, 10, 30), location: t('Herzzentrum, 3rd floor'), notes: t('Bring growth chart'), remindMinutesBefore: 60, done: false });
    this.appointments.add({ title: t('Hebamme home visit'), provider: 'Klara Hoffmann', kind: 'hebamme', dateTime: at(5, 14), location: t('Home'), notes: '', remindMinutesBefore: 30, done: false });
    this.appointments.add({ title: t('Echocardiogram'), provider: 'Dr. Weber', kind: 'doctor', dateTime: at(-12, 9), location: 'Herzzentrum', notes: '', remindMinutesBefore: 60, done: true });

    this.feeding.log({ kind: 'pump', at: hoursAgo(9), amountMl: 90, durationMin: 20, note: '' });
    this.feeding.log({ kind: 'pump', at: hoursAgo(6), amountMl: 80, durationMin: 18, note: '' });
    this.feeding.log({ kind: 'feed', at: hoursAgo(3), amountMl: 70, durationMin: 25, note: t('Took it slowly') });
    this.feeding.setPlan('pump', { enabled: true, everyMinutes: 180 });
    this.feeding.setPlan('feed', { enabled: true, everyMinutes: 180 });

    const start = toDateInput(birth);
    this.medication.addMedication({ name: t('Vitamin D drops'), dose: t('1 drop'), times: ['09:00'], startDate: start, endDate: '', active: true, note: '' });
    this.medication.addMedication({ name: t('Iron supplement'), dose: t('0.5 ml'), times: ['08:00', '20:00'], startDate: start, endDate: '', active: true, note: t('Give with feed') });

    this.questions.add(t('How should we adjust feeding volumes as she grows?'), 'feeding');
    this.questions.add(t('Which signs mean we should call the clinic the same day?'), 'cardiology');
    this.questions.add(t('When is the next echo scheduled?'), 'general');

    const weeklySpo2 = [93, 94, 92, 95, 94, 96, 95, 95];
    weeklySpo2.forEach((spo2, i) => {
      const daysBack = (weeklySpo2.length - 1 - i) * 7;
      this.vitals.add({
        at: at(-daysBack, 9),
        weightKg: +(3.3 + i * 0.22).toFixed(2),
        heightCm: +(50 + i * 1.1).toFixed(1),
        spo2,
        heartRate: 148 - i,
        systolic: null,
        diastolic: null,
        temperatureC: null,
        note: '',
      });
    });

    this.episodes.add({ type: 'feeding-refusal', startedAt: hoursAgo(30), severity: 'mild', spo2: null, note: t('Refused second feed, fine later'), resolved: true });
    this.episodes.add({ type: 'cyanosis', startedAt: hoursAgo(80), severity: 'moderate', spo2: 88, note: t('During crying, recovered in a few minutes'), resolved: true });

    this.reports.add({ title: t('Echocardiogram summary'), kind: 'echo', date: toDateInput(new Date(now - 12 * DAY)), summary: t('Demo entry – no real data'), fileName: '', dataUrl: '' });

    this.milestones.add({ title: t('First smile'), date: toDateInput(new Date(now - 35 * DAY)), category: 'social', note: '' });
    this.milestones.add({ title: t('Holds head up'), date: toDateInput(new Date(now - 14 * DAY)), category: 'motor', note: '' });

    this.emergency.save({
      diagnosis: t('Congenital heart disease (demo profile)'),
      allergies: t('None known'),
      erInstructions: t('Call 112. Bring the emergency card and medication list. Ask for the paediatric cardiology on-call team.'),
      hospital: 'Herzzentrum (demo)',
      contactName: 'Sam',
      contactPhone: '+49 151 0000 3333',
      bloodType: '',
    });
  }
}
