import type { ParsedIntent, IntentQuestion } from '../types';
import {
  startOfDay,
  addDays,
  addMinutes,
  setTime,
  parseExplicitDate,
} from './dateUtils';

// Number words to digits (English + Tamil)
const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fifteen: 15, twenty: 20, thirty: 30, forty: 40, fortyfive: 45,
  half: 30, quarter: 15,
  // Tamil numerals
  onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7,
  ettu: 8, onbadhu: 9, pattu: 10,
};

// Map common Tamil healthcare/time words to transliterated English so the
// regex-based parser can match them after normalization.
const TAMIL_MAP: Record<string, string> = {
  'நாளை': 'tomorrow',
  'இன்று': 'today',
  'மணிக்கு': 'manikku',
  'மணிக்கும்': 'manikkum',
  'காலை': 'kalai morning',
  'மாலை': 'maalai evening',
  'மாதம்': 'maadam',
  'ஒரு': 'one',
  'இரண்டு': 'two',
  'மூன்று': 'three',
  'நான்கு': 'four',
  'ஐந்து': 'five',
  'ஆறு': 'six',
  'ஏழு': 'seven',
  'எட்டு': 'eight',
  'ஒன்பது': 'nine',
  'பத்து': 'ten',
  'மணி': 'hour',
  'நிமிடம்': 'nimisham minute',
  'முன்பு': 'munnadi before',
  'முன்னால்': 'munnadi before',
  'நினைவூட்டு': 'remind',
  'நினைவூட்டவும்': 'remind',
  'சந்திப்பு': 'appointment',
  'மருத்துவமனை': 'hospital',
  'மருத்துவர்': 'doctor',
  'டாக்டர்': 'doctor',
  'சோதனை': 'checkup',
  'மாலையில்': 'evening',
  'காலையில்': 'morning',
};

// Normalize Tamil/English mixed text into a searchable lower-case form
function normalize(text: string): string {
  let result = text;
  // Replace known Tamil words with transliterated equivalents first
  for (const [ta, en] of Object.entries(TAMIL_MAP)) {
    result = result.split(ta).join(` ${en} `);
  }
  return result
    .toLowerCase()
    .replace(/[\u0b80-\u0bff]/g, ' ') // strip any remaining Tamil unicode
    .replace(/\s+/g, ' ')
    .trim();
}

// ---- Date extraction ---------------------------------------------------------

function extractDate(text: string): Date | null {
  const t = normalize(text);

  if (/\btoday\b/.test(t)) return startOfDay(new Date());

  if (/\btomorrow\b/.test(t)) {
    return startOfDay(addDays(new Date(), 1));
  }

  // "day after tomorrow"
  if (/day\s+after\s+tomorrow/.test(t)) {
    return startOfDay(addDays(new Date(), 2));
  }

  // weekday names — next occurrence
  const weekdays = [
    'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
  ];
  for (let i = 0; i < weekdays.length; i++) {
    const name = weekdays[i];
    if (new RegExp(`\\b${name}\\b|\\b${name.slice(0, 3)}\\b`).test(t)) {
      const today = new Date().getDay();
      let delta = i - today;
      if (delta <= 0) delta += 7; // next occurrence, not today
      return startOfDay(addDays(new Date(), delta));
    }
  }

  // "next monday" etc
  const nextMatch = t.match(/next\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/);
  if (nextMatch) {
    const idx = weekdays.indexOf(nextMatch[1]);
    const today = new Date().getDay();
    let delta = idx - today;
    if (delta <= 0) delta += 7;
    return startOfDay(addDays(new Date(), delta));
  }

  // explicit date dd/mm/yyyy or yyyy-mm-dd
  const dateToken = text.match(/(\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2})/);
  if (dateToken) {
    const d = parseExplicitDate(dateToken[1]);
    if (d) return startOfDay(d);
  }

  // "25th" / "on the 25th"
  const dayOfMonth = t.match(/(?:on\s+(?:the\s+)?)(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (dayOfMonth) {
    const day = Number(dayOfMonth[1]);
    if (day >= 1 && day <= 31) {
      let candidate = new Date();
      candidate.setDate(day);
      if (candidate.getDate() !== day) {
        candidate = addDays(candidate, 1); // month overflow
      }
      if (isPastDay(candidate)) candidate = addDays(candidate, 1);
      return startOfDay(candidate);
    }
  }

  return null;
}

function isPastDay(d: Date): boolean {
  return startOfDay(d).getTime() < startOfDay(new Date()).getTime();
}

// ---- Time extraction ---------------------------------------------------------

function extractTime(text: string): { hours: number; minutes: number } | null {
  const t = normalize(text);

  // 24-hour "14:30", "14 hours" pattern
  let m = text.match(/\b(\d{1,2}):(\d{2})\b/);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h >= 0 && h < 24 && min >= 0 && min < 60) return { hours: h, minutes: min };
  }

  // "10 am", "10 a.m.", "10am"
  m = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)\b/);
  if (m) {
    let h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const mer = m[3].replace(/\./g, '');
    if (mer === 'pm' && h !== 12) h += 12;
    if (mer === 'am' && h === 12) h = 0;
    if (h >= 0 && h < 24 && min >= 0 && min < 60) return { hours: h, minutes: min };
  }

  // "in the morning" / "in the afternoon" / "in the evening" / "at night"
  const periodMatch = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(morning|afternoon|evening|night)\b/);
  if (periodMatch) {
    let h = Number(periodMatch[1]);
    const min = periodMatch[2] ? Number(periodMatch[2]) : 0;
    const period = periodMatch[3];
    if (period === 'afternoon' && h < 12) h += 12;
    if (period === 'evening' && h < 12) h += 12;
    if (period === 'night' && h < 12) h += 12;
    return { hours: h, minutes: min };
  }

  // bare number followed by o'clock
  m = t.match(/\b(\d{1,2})\s*o['’]?clock\b/);
  if (m) {
    const h = Number(m[1]);
    if (h >= 1 && h <= 12) return { hours: h, minutes: 0 };
  }

  // Tamil-style transliteration: "pathu manikkum" / "10 manikku"
  if (/\bmanikku\b|\bmanikkum\b/.test(t)) {
    const num = t.match(/\b(\d{1,2})\b/);
    if (num) {
      let h = Number(num[1]);
      if (/\b kalai\b/.test(t) && h !== 12) h = h; // morning
      if (/\b(maadam|maalai|night)\b/.test(t) && h < 12) h += 12;
      if (h >= 0 && h < 24) return { hours: h, minutes: 0 };
    }
  }

  // bare "at 10" — ambiguous, assume AM if early, else keep
  m = t.match(/\bat\s+(\d{1,2})\b/);
  if (m) {
    const h = Number(m[1]);
    if (h >= 1 && h <= 12) return { hours: h, minutes: 0 };
  }

  return null;
}

// ---- Lead time extraction ----------------------------------------------------

function extractLeadMinutes(text: string): number | null {
  const t = normalize(text);

  // "one hour before", "1 hour before", "remind me one hour before"
  let m = t.match(/(\d+)\s*(?:hour|hr)s?\s*(?:and\s*(\d+)\s*(?:min|minute)s?)?\s*before/);
  if (m) {
    let mins = Number(m[1]) * 60;
    if (m[2]) mins += Number(m[2]);
    return mins;
  }

  m = t.match(/(one|two|three|four|five|six|seven|eight|nine|ten|half|quarter)\s*(?:hour|hr)s?\s*before/);
  if (m && NUMBER_WORDS[m[1]] != null) {
    return NUMBER_WORDS[m[1]] * 60;
  }

  // "30 minutes before", "10 min before"
  m = t.match(/(\d+)\s*(?:min|minute)s?\s*before/);
  if (m) return Number(m[1]);

  // "remind me 2 hours before"
  m = t.match(/remind\s+me\s+(\d+)\s*(?:hour|hr)s?\s*before/);
  if (m) return Number(m[1]) * 60;

  // Tamil: "orantu munnadi" / "one hour munnadi"
  if (/munnadi|munnadiya/.test(t)) {
    const num = t.match(/(\d+)\s*(?:hour|hr|nimisham|min)/);
    if (num) {
      if (/hour|hr/.test(t)) return Number(num[1]) * 60;
      return Number(num[1]);
    }
    if (/one\s*(?:hour|hr)/.test(t)) return 60;
    if (/half\s*(?:hour|hr)/.test(t)) return 30;
  }

  // "remind me before" with no number → default 60 min
  if (/remind\s+me\s+before/.test(t) || /remind.*before/.test(t)) {
    return 60;
  }

  return null;
}

// ---- Title extraction --------------------------------------------------------

function extractTitle(text: string): string | null {
  const t = normalize(text);
  // "hospital appointment", "doctor appointment", "checkup"
  if (/\bhospital\b/.test(t)) return 'Hospital appointment';
  if (/\bdoctor\b|physician/.test(t)) return 'Doctor appointment';
  if (/\bcheckup\b|check\s*up/.test(t)) return 'Health checkup';
  if (/\bpharmacy\b|medical\s*shop|tablet/.test(t)) return 'Pharmacy pickup';
  if (/\b lab\b|blood\s*test|scan|x-?ray/.test(t)) return 'Lab / diagnostic visit';
  if (/\bdialysis\b/.test(t)) return 'Dialysis session';
  if (/\bvaccin|injection/.test(t)) return 'Vaccination';
  if (/appointment/.test(t)) return 'Appointment';
  return null;
}

// ---- Main parse --------------------------------------------------------------

export function parseIntent(rawText: string): ParsedIntent {
  const text = rawText.trim();
  const missing: ('date' | 'time')[] = [];

  const dateOnly = extractDate(text);
  const time = extractTime(text);

  let appointmentAt: string | null = null;

  if (dateOnly && time) {
    appointmentAt = setTime(dateOnly, time.hours, time.minutes).toISOString();
  } else if (dateOnly && !time) {
    missing.push('time');
  } else if (!dateOnly && time) {
    // default to today; if the time already passed, move to tomorrow
    let base = new Date();
    const candidate = setTime(base, time.hours, time.minutes);
    if (candidate.getTime() < Date.now()) base = addDays(base, 1);
    appointmentAt = setTime(base, time.hours, time.minutes).toISOString();
    missing.push('date');
  } else {
    missing.push('date', 'time');
  }

  let leadMinutes = extractLeadMinutes(text);
  let reminderAt: string | null = null;

  if (appointmentAt && leadMinutes != null) {
    reminderAt = addMinutes(new Date(appointmentAt), leadMinutes).toISOString();
  } else if (appointmentAt && leadMinutes == null) {
    // default reminder 60 min before if none specified
    leadMinutes = 60;
    reminderAt = addMinutes(new Date(appointmentAt), leadMinutes).toISOString();
  }

  return {
    appointmentAt,
    reminderAt,
    leadMinutes,
    title: extractTitle(text),
    missing,
    rawText: text,
  };
}

export function followUpQuestion(
  parsed: ParsedIntent,
  lang: 'en-IN' | 'ta-IN'
): IntentQuestion | null {
  if (parsed.missing.length === 0) return null;
  const field = parsed.missing[0];
  if (field === 'date') {
    return {
      field: 'date',
      questionEn: 'On which day is your appointment? For example, say "tomorrow" or "25th of December".',
      questionTa: 'உங்கள் சந்திப்பு எந்த நாளில்? உதாரணமாக "நாளை" அல்லது "டிசம்பர் 25" எனச் சொல்லுங்கள்.',
    };
  }
  return {
    field: 'time',
    questionEn: 'What time is your appointment? For example, say "10 AM" or "2:30 in the afternoon".',
    questionTa: 'உங்கள் சந்திப்பு என்ன நேரம்? உதாரணமாக "காலை 10" அல்லது "மாலை 2:30" எனச் சொல்லுங்கள்.',
  };
}

// Merge a previously-parsed intent with a follow-up answer text.
export function mergeIntent(
  base: ParsedIntent,
  answerText: string
): ParsedIntent {
  const follow = parseIntent(answerText);
  const missing = [...base.missing];

  let appointmentAt = base.appointmentAt;
  let reminderAt = base.reminderAt;
  let leadMinutes = base.leadMinutes;

  const baseDate = base.appointmentAt ? new Date(base.appointmentAt) : null;
  const followDate = extractDate(answerText);
  const followTime = extractTime(answerText);

  if (base.missing.includes('date') && followDate) {
    if (baseDate && followTime) {
      appointmentAt = setTime(followDate, followTime.hours, followTime.minutes).toISOString();
    } else if (baseDate) {
      const bt = new Date(base.appointmentAt!);
      appointmentAt = setTime(followDate, bt.getHours(), bt.getMinutes()).toISOString();
    } else if (followTime) {
      appointmentAt = setTime(followDate, followTime.hours, followTime.minutes).toISOString();
    } else {
      appointmentAt = setTime(followDate, 9, 0).toISOString();
      missing.push('time');
    }
    const i = missing.indexOf('date');
    if (i >= 0) missing.splice(i, 1);
  }

  if (base.missing.includes('time') && followTime) {
    if (baseDate) {
      appointmentAt = setTime(baseDate, followTime.hours, followTime.minutes).toISOString();
    } else if (followDate) {
      appointmentAt = setTime(followDate, followTime.hours, followTime.minutes).toISOString();
    } else {
      let base2 = new Date();
      const cand = setTime(base2, followTime.hours, followTime.minutes);
      if (cand.getTime() < Date.now()) base2 = addDays(base2, 1);
      appointmentAt = setTime(base2, followTime.hours, followTime.minutes).toISOString();
    }
    const i = missing.indexOf('time');
    if (i >= 0) missing.splice(i, 1);
  }

  if (appointmentAt) {
    if (leadMinutes == null) leadMinutes = 60;
    reminderAt = addMinutes(new Date(appointmentAt), leadMinutes).toISOString();
  }

  return {
    appointmentAt,
    reminderAt,
    leadMinutes,
    title: base.title || follow.title,
    missing,
    rawText: `${base.rawText} ${answerText}`.trim(),
  };
}
