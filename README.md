# RuralCare AI

AI-assisted rural healthcare access and referral platform (MERN).
AI is decision support only. Doctors make every clinical decision.

```
ruralcare-ai/
├── server/   Express 5 + Mongoose API (CommonJS)
└── client/   React + Vite + Tailwind
```


## Features
- **Four roles** with separate dashboards: patient, health worker, doctor, admin (role-based access, JWT login)
- **Patient records**: registration, search, medical history, allergies, medications, vitals
- **Consultation workflow**: health worker records symptoms and vitals, reviews AI output, sends to a doctor; the doctor decides
- **AI decision support** (Anthropic Claude, backend only): assessment with a suggested priority, doctor-facing history summary, and voice/text symptom extraction in English, Hindi and Bengali. Every AI result is validated and shows a disclaimer; nothing AI-generated is saved as a diagnosis or prescription
- **Referrals** between facilities (Created, Accepted, Scheduled, Completed, Cancelled), using real facility and department data
- **Appointments** with server-calculated free slots and double-booking protection
- **Follow-ups** with today / overdue / upcoming views calculated by date logic
- **Admin analytics**, facility monitoring and an audit log

## Tech stack
React, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts, Node.js, Express 5, MongoDB, Mongoose, JWT, bcrypt, Zod.

## 1. Requirements
- Node.js 20 or newer
- A MongoDB database (required, there is no fake data layer):
  - Local: install MongoDB Community, it runs at `mongodb://127.0.0.1:27017`
  - or free cloud: MongoDB Atlas, copy the connection string

## 2. Start the backend
```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Open `server/.env` and fill in:
- `MONGO_URI` (your connection string)
- `JWT_SECRET` (run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the result)
- `AI_API_KEY` (optional, your Anthropic key; without it the AI buttons say "not set up")

Then:
```bash
npm run seed     # loads demo data (DELETES existing RuralCare data first)
npm run dev      # http://localhost:5000
```
Check http://localhost:5000/api/health. It should show `"database":"connected"`.

## 3. Start the frontend
```bash
cd client
npm install
npm run dev      # http://localhost:5173
```

## 4. Demo accounts (created by `npm run seed`)
Password for all: `Password@123` (or your `SEED_PASSWORD`)

| Role | Email | Facility |
|---|---|---|
| Admin | admin@ruralcare.test | none |
| Doctor | doctor.phc@ruralcare.test | Sundarpur PHC |
| Doctor | doctor.district@ruralcare.test | Demo District Hospital |
| Health worker | hw.sundarpur@ruralcare.test | Sundarpur PHC |
| Health worker | hw.rampur@ruralcare.test | Sundarpur PHC |
| Patient | patient@ruralcare.test | linked to Ramesh Kumar |

The district doctor exists so you can accept referrals as the *receiving* facility.

## 5. Primary demo flow (test checklist)
1. Log in as `hw.sundarpur` → Patients → open **Ramesh Kumar** → **New consultation**.
2. Pick symptoms, enter vitals → Save → **Run assessment** (needs `AI_API_KEY`) → tick the review box, choose a doctor and priority → **Send to doctor**.
3. Log out, log in as `doctor.phc` → open the waiting case → **Generate summary** (AI summary sits beside the original record).
4. Choose **Refer to another facility** → pick *Demo District Hospital* + a department → add a follow-up for the health worker → **Complete consultation**.
5. Log in as `doctor.district` → Referrals → **Accept** → **Schedule appointment** (pick a free slot) → later **Mark completed**.
   (Doctors need availability: the seeded doctors work Mon-Sat 09:00-13:00. Change it under *My availability*.)
6. Log in as `hw.sundarpur` → Follow-ups → see today's / overdue / upcoming.
7. Log in as `patient` → dashboard shows appointment, referral and notifications.
8. Log in as `admin` → dashboard, facilities, users, analytics, audit log.

## 6. Tests
```bash
cd server && npm test     # 9 tests of the plain rules (dates, slots, referral order, queue, vitals, AI output checks). No DB needed.
```

## 7. How the pieces connect
```
React page -> services/*.js (Axios) -> /api route -> middleware (login, role, validation)
          -> controller -> service (rules) -> Mongoose model -> MongoDB
AI:  controller -> services/ai/*Service.js -> aiProvider.js -> providers/anthropicProvider.js -> Anthropic
```
To change AI provider: add a file in `server/services/ai/providers/` with a `generateText({system, prompt})` function and register it in `aiProvider.js`.

## 8. Decisions made (change any of them)
- Public registration creates **patients only**; staff are created by an admin.
- Patient code + date of birth links a new account to an existing patient record.
- Dates are `YYYY-MM-DD` strings in `APP_TIMEZONE` (default Asia/Kolkata).
- Temperature is in °F, weight in kg.
- Referral accept/complete is allowed only for staff of the receiving facility (or an admin).
- Doctor availability is a weekly schedule on the doctor's user record; free slots are calculated by the server.
- OVERDUE follow-ups are calculated from the date, not stored.
- Voice input uses the browser's speech recognition.
- Reports are text notes (no file upload).
- Extra files beyond your suggested structure: `validators/`, `mock/sampleData.js`, `seed.js`, `tests/`, `dashboardController`, `Notification` and `AuditLog` models, `client/src/pages/shared/`.
- `server/_older_backup/` holds an earlier, different backend that was already in the folder (ES modules, Gemini). It is not used. Delete it when you no longer need it.

## 9. Known limits
- Not yet tested against a live MongoDB in the build environment (it was blocked there). Pure rules are unit-tested and the API boots, routes, validates and rejects correctly. If something fails on first run, send me the error and I will fix it.
- Login token is kept in localStorage (simple; a cookie-based session is stronger).
- Passwords cannot be reset by users yet (admin can set one).
- AI safety checks catch common bad wording but are a safety net, not a guarantee. A clinician must review everything.
