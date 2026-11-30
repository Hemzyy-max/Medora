# MEDORA — Voice-first healthcare coordination assistant

MEDORA is a multilingual, voice-first healthcare coordination assistant built for Indian patients and caregivers. It helps you **create appointment reminders using your voice** in English or Tamil, confirms the details aloud, and keeps everything on a simple dashboard.

> **Safety:** MEDORA is a coordination assistant, not a diagnostic or treatment tool. It never prescribes medication, diagnoses diseases, or gives treatment advice. Always contact your doctor for medical concerns.

---

## Features

- **Voice-first input** — tap the microphone and speak naturally. Uses the browser's native Web Speech API (no API keys, no paid services).
- **Bilingual** — switch between **Indian English (en-IN)** and **Tamil (ta-IN)** at any time. Spoken responses use `speechSynthesis` with a matching voice when available.
- **Deterministic intent parsing** — understands phrases like *"I have a hospital appointment tomorrow at 10 AM. Remind me one hour before."* Supports:
  - Relative dates: today, tomorrow, day after tomorrow, weekdays, "next Monday"
  - Explicit dates: `25/12/2026`, `2026-12-25`, "25th of December"
  - Times: `10 AM`, `2:30 PM`, "6 in the evening", `14:30`, "10 o'clock", Tamil-style "10 manikku"
  - Reminder lead times: "one hour before", "30 minutes before", "remind me before" (defaults to 60 min)
- **Follow-up questions** — if the date or time is missing or ambiguous, MEDORA asks a follow-up aloud and merges the answer.
- **Explicit confirmation** — nothing is saved silently. MEDORA repeats the details aloud and shows a confirmation screen with Confirm and Edit actions.
- **Dashboard** — upcoming / all / past filters, mark-done toggle, edit and delete.
- **Reminder details** — full edit and delete with a confirmation dialog.
- **Persistent storage** — reminders are saved to `localStorage` and survive reloads. Two clearly-labelled demo reminders are seeded on first run.
- **Reliability** — handles microphone permission denial, unsupported browsers, silence, network errors, low-confidence transcripts, and duplicate submissions. A text-input fallback is always available.
- **Mobile-first, responsive design** — large touch targets, readable typography, teal/green accents on white, works on Android browsers and desktop.

---

## Tech stack

- **React 18** + **Vite**
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`) for speech-to-text
- **`speechSynthesis`** for spoken responses
- **Supabase** (PostgreSQL) for persistent reminder storage, with a localStorage fallback for offline resilience (no authentication required)

---

## Getting started

```bash
# install dependencies
npm install

# start the dev server
npm run dev
```

Then open the printed local URL in your browser.

### Build for production

```bash
npm run build
npm run preview
```

---

## How to use

1. **Choose a language** on the welcome screen (English or Tamil).
2. **Tap the microphone** on the voice assistant screen and speak, for example:
   - *"I have a hospital appointment tomorrow at 10 AM. Remind me one hour before."*
   - *"Doctor visit on 25th December at 4 PM, remind 30 minutes before."*
   - *"நாளை காலை 10 மணிக்கு மருத்துவமனை சந்திப்பு. ஒரு மணி நேரம் முன்பு நினைவூட்டவும்."*
3. If the date or time is missing, MEDORA will **ask a follow-up question** — answer by voice or text.
4. **Review the details** on the confirmation screen. MEDORA also reads them aloud. Tap **Confirm & Save** or **Edit details** to change anything.
5. See your saved reminder on the **dashboard**. Tap any card to view, edit, or delete it.

### Text fallback

If your browser doesn't support voice recognition, or you prefer typing, use the text box below the microphone. Type the same kind of sentence and press **Send**.

---

## Browser support

- **Chrome / Edge (desktop & Android)** — full voice recognition and synthesis support, including `ta-IN` and `en-IN`.
- **Safari (iOS & macOS)** — supports `webkitSpeechRecognition` and `speechSynthesis`; Tamil voice availability depends on the device's installed voices.
- **Firefox** — does not currently implement the Web Speech Recognition API. MEDORA detects this and shows the text-input fallback automatically.

For Tamil speech output, ensure a Tamil voice is installed in your operating system's accessibility / text-to-speech settings.

---

## Project structure

```
src/
  components/        # reusable UI (Button, Card, MicButton, TopBar, Logo, etc.)
  hooks/             # useSpeechRecognition, useSpeechSynthesis
  lib/               # intentEngine, dateUtils, storage (Supabase), supabaseClient, i18n (translations)
  screens/           # Welcome, Voice, Confirm, Success, Dashboard, Details
  types.ts           # shared TypeScript types
  App.tsx            # routing + state
  main.tsx, index.css
```

---

## Notes

- Reminders are stored in a Supabase PostgreSQL database and persist across devices and reloads. If the network is unavailable, MEDORA falls back to localStorage so the app keeps working offline.
- The reminder "firing" is shown on the dashboard by date/time; this is a coordination aid, not a guaranteed push-notification system (browsers require additional permissions for background notifications).
- Two demo reminders are seeded in the database and clearly labelled. They can be deleted like any other reminder.
