import type { Reminder } from '../types';
import { supabase, type ReminderRow } from './supabaseClient';

const KEY = 'medora:reminders:v1';

function rowToReminder(row: ReminderRow): Reminder {
  return {
    id: row.id,
    title: row.title,
    appointmentAt: row.appointment_at,
    reminderAt: row.reminder_at,
    leadMinutes: row.lead_minutes,
    notes: row.notes ?? undefined,
    status: row.status,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  };
}

function reminderToRow(r: Reminder): Omit<ReminderRow, 'created_at'> {
  return {
    id: r.id,
    title: r.title,
    appointment_at: r.appointmentAt,
    reminder_at: r.reminderAt,
    lead_minutes: r.leadMinutes,
    notes: r.notes ?? null,
    status: r.status,
    is_demo: r.isDemo ?? false,
  };
}

// ---- localStorage fallback (offline / network failure) ----

function localLoad(): Reminder[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Reminder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function localSave(reminders: Reminder[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(reminders));
  } catch {
    // ignore
  }
}

// ---- Public API (Supabase-first with localStorage fallback) ----

export async function loadReminders(): Promise<Reminder[]> {
  try {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .order('appointment_at', { ascending: true });
    if (error) throw error;
    const reminders = (data as ReminderRow[]).map(rowToReminder);
    localSave(reminders);
    return reminders;
  } catch {
    return localLoad();
  }
}

export async function createReminder(
  reminder: Reminder
): Promise<Reminder[]> {
  try {
    const { error } = await supabase
      .from('reminders')
      .insert(reminderToRow(reminder));
    if (error) throw error;
    return loadReminders();
  } catch {
    const all = localLoad();
    const next = [reminder, ...all];
    localSave(next);
    return next;
  }
}

export async function updateReminder(
  id: string,
  patch: Partial<Reminder>
): Promise<Reminder[]> {
  const rowPatch: Partial<ReminderRow> = {};
  if (patch.title !== undefined) rowPatch.title = patch.title;
  if (patch.appointmentAt !== undefined) rowPatch.appointment_at = patch.appointmentAt;
  if (patch.reminderAt !== undefined) rowPatch.reminder_at = patch.reminderAt;
  if (patch.leadMinutes !== undefined) rowPatch.lead_minutes = patch.leadMinutes;
  if (patch.notes !== undefined) rowPatch.notes = patch.notes ?? null;
  if (patch.status !== undefined) rowPatch.status = patch.status;
  if (patch.isDemo !== undefined) rowPatch.is_demo = patch.isDemo;

  try {
    const { error } = await supabase.from('reminders').update(rowPatch).eq('id', id);
    if (error) throw error;
    return loadReminders();
  } catch {
    const all = localLoad().map((r) => (r.id === id ? { ...r, ...patch } : r));
    localSave(all);
    return all;
  }
}

export async function deleteReminder(id: string): Promise<Reminder[]> {
  try {
    const { error } = await supabase.from('reminders').delete().eq('id', id);
    if (error) throw error;
    return loadReminders();
  } catch {
    const all = localLoad().filter((r) => r.id !== id);
    localSave(all);
    return all;
  }
}

export function makeId(): string {
  // Use crypto.randomUUID when available (modern browsers), else fallback
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `r_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
