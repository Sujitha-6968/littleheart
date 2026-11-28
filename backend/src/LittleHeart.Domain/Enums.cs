namespace LittleHeart.Domain;

// The API serialises these as kebab-case strings ("feeding-refusal"), which is exactly
// what the Angular models use, so the frontend needs no mapping layer.
public enum AppointmentKind { Doctor, Hebamme, Therapy, Other }
public enum PlanKind { Pump, Feed }
public enum DoseStatus { Given, Skipped }
public enum QuestionCategory { Cardiology, Feeding, Growth, Medication, General }
public enum QuestionStatus { Open, Asked }
public enum ReportKind { Echo, Bloodwork, Discharge, Imaging, Other }
public enum EpisodeType { Cyanosis, FeedingRefusal, Breathlessness, Lethargy, Other }
public enum Severity { Mild, Moderate, Severe }
public enum MilestoneCategory { Motor, Social, Feeding, Other }
