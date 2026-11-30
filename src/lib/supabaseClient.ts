import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: false,
  },
});

export interface ReminderRow {
  id: string;
  title: string;
  appointment_at: string;
  reminder_at: string;
  lead_minutes: number;
  notes: string | null;
  status: 'pending' | 'done' | 'snoozed';
  is_demo: boolean;
  created_at: string;
}
