export interface Entity {
  id: string;
}

/** A single (x, y) point for charts. x is a timestamp in ms. */
export interface SeriesPoint {
  x: number;
  y: number;
}

export interface BabyProfile {
  name: string;
  birthDate: string; // YYYY-MM-DD
  parentName: string;
}

// ---- Appointments -----------------------------------------------------------
export type AppointmentKind = 'doctor' | 'hebamme' | 'therapy' | 'other';

export interface Appointment extends Entity {
  title: string;
  provider: string;
  kind: AppointmentKind;
  dateTime: string; // YYYY-MM-DDTHH:mm, local time
  location: string;
  notes: string;
  remindMinutesBefore: number;
  done: boolean;
}

// ---- Pump & feeding ---------------------------------------------------------
export type PlanKind = 'pump' | 'feed';

export interface FeedingEntry extends Entity {
  kind: PlanKind;
  at: string;
  amountMl: number | null;
  durationMin: number | null;
  note: string;
}

export interface FeedingPlan {
  enabled: boolean;
  everyMinutes: number;
  from: string; // HH:mm
  to: string; // HH:mm
}

// ---- Medication -------------------------------------------------------------
export interface Medication extends Entity {
  name: string;
  dose: string;
  times: string[]; // HH:mm
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // empty / null = open ended
  active: boolean;
  note: string;
}

export type DoseStatus = 'given' | 'skipped';

export interface DoseLog extends Entity {
  medicationId: string;
  slot: number; // scheduled timestamp (ms)
  takenAt: number;
  status: DoseStatus;
}

// ---- Questions --------------------------------------------------------------
export type QuestionCategory = 'cardiology' | 'feeding' | 'growth' | 'medication' | 'general';

export interface DoctorQuestion extends Entity {
  text: string;
  category: QuestionCategory;
  createdAt: number;
  status: 'open' | 'asked';
  answer: string;
}

// ---- Growth & vitals --------------------------------------------------------
export interface Vital extends Entity {
  at: string;
  weightKg: number | null;
  heightCm: number | null;
  spo2: number | null;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  temperatureC: number | null;
  note: string;
}

export type VitalMetric = 'weightKg' | 'heightCm' | 'spo2' | 'heartRate';

// ---- Reports ----------------------------------------------------------------
export type ReportKind = 'echo' | 'bloodwork' | 'discharge' | 'imaging' | 'other';

export interface Report extends Entity {
  title: string;
  kind: ReportKind;
  date: string;
  summary: string;
  fileName: string;
  dataUrl: string;
}

// ---- Symptom / episode log --------------------------------------------------
export type EpisodeType = 'cyanosis' | 'feeding-refusal' | 'breathlessness' | 'lethargy' | 'other';
export type Severity = 'mild' | 'moderate' | 'severe';

export interface Episode extends Entity {
  type: EpisodeType;
  startedAt: string;
  severity: Severity;
  spo2: number | null;
  note: string;
  resolved: boolean;
}

// ---- Care team --------------------------------------------------------------
export interface Contact extends Entity {
  name: string;
  role: string;
  clinic: string;
  phone: string;
  email: string;
  primary: boolean;
}

// ---- Milestones -------------------------------------------------------------
export type MilestoneCategory = 'motor' | 'social' | 'feeding' | 'other';

export interface Milestone extends Entity {
  title: string;
  date: string;
  category: MilestoneCategory;
  note: string;
}

// ---- Emergency card ---------------------------------------------------------
export interface EmergencyProfile {
  diagnosis: string;
  allergies: string; // comma separated
  erInstructions: string;
  hospital: string;
  contactName: string;
  contactPhone: string;
  bloodType: string;
}
