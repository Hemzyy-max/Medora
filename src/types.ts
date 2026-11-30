export type Lang = 'en-IN' | 'ta-IN';

export type Screen =
  | 'welcome'
  | 'voice'
  | 'confirm'
  | 'success'
  | 'dashboard'
  | 'details';

export type ReminderStatus = 'pending' | 'done' | 'snoozed';

export interface Reminder {
  id: string;
  title: string;
  appointmentAt: string; // ISO string for appointment date/time
  reminderAt: string; // ISO string for when reminder should fire
  leadMinutes: number; // minutes before appointment
  notes?: string;
  status: ReminderStatus;
  createdAt: string; // ISO string
  isDemo?: boolean;
}

export interface ParsedIntent {
  appointmentAt: string | null; // ISO string
  reminderAt: string | null; // ISO string
  leadMinutes: number | null;
  title: string | null;
  missing: ('date' | 'time')[];
  rawText: string;
}

export interface IntentQuestion {
  field: 'date' | 'time';
  questionEn: string;
  questionTa: string;
}
