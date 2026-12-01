# RuralCare client (React + Vite + Tailwind)

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

In development Vite forwards `/api/*` to `http://localhost:5000` (see `vite.config.js`).
For a deployed API set `VITE_API_URL` (see `.env.example`).

Without the backend running, the login and register pages work and every API call shows a
"Cannot reach the server" message. Nothing is mocked or faked.

## How the code is organised

| Folder | What it holds |
|---|---|
| `src/services/` | One file per backend resource. Only place that calls Axios. |
| `src/context/AuthContext.jsx` | Logged-in user, login/register/logout, token in localStorage |
| `src/routes/` | `AppRoutes.jsx` (all URLs) and `ProtectedRoute.jsx` (login + role guard) |
| `src/components/` | Reusable pieces (`ui.jsx` primitives, forms, cards, patient record, AI panels, charts) |
| `src/pages/<role>/` | Screens for patient, healthworker, doctor, admin |
| `src/pages/shared/` | Referrals, appointments, follow-ups lists reused by several roles |
| `src/hooks/` | `useFetch` (load data), `useDebounce` (search box) |
| `src/utils/` | constants, formatting, sidebar links |

Adding a feature: add a function in `services/`, a page in `pages/<role>/`, a route in
`AppRoutes.jsx` and a link in `utils/navigation.js`.

## API contract the backend must follow

All paths are under `/api`. Auth is `Authorization: Bearer <jwt>`. Errors are
`{ "message": "...", "details": [{ "field", "message" }] }` with a normal HTTP status.
A 401 logs the user out.

**Auth**
- `POST /auth/login {email,password}` → `{ token, user }`
- `POST /auth/register {name,email,password,phone?,dateOfBirth,gender,patientCode?}` → `{ token, user }` (patients only)
- `GET /auth/me` → `{ user }`. `user` has `_id, name, email, role, facility?{_id,name}, patientProfile?, availability[]`

**Patients**
- `GET /patients?search=` → `{ patients[] }` · `POST /patients` → `{ patient }` · `PUT /patients/:id` → `{ patient }`
- `GET /patients/:id` → `{ patient, medicalRecords[], consultations[], referrals[], followUps[] }` (patient has virtual `age`)
- `POST /patients/:id/medical-records {type,title,description?,recordedDate?}`
- `GET /patients/:id/consultations` → `{ consultations[] }`

**Consultations**
- `POST /consultations {patientId,symptoms[],symptomNotes?,duration?,vitals?}` → `{ consultation }`
- `GET /consultations/:id` → `{ consultation }` (patient/doctor/healthWorker populated; `aiAssessment`, `aiSummary`, `doctorDecision` kept separate)
- `GET /consultations?status=` · `PUT /consultations/:id` (clears AI output)
- `POST /consultations/:id/send {doctorId,queuePriority}` (health worker chooses priority)
- `POST /consultations/:id/decision {clinicalNotes,decision,decisionNotes?}` (doctor)

**AI** (never called from the browser directly)
- `POST /ai/assessment {consultationId}` → `{ assessment{priority,summary,concerningFactors[],missingInformation[],suggestedNextStep,generatedAt}, disclaimer }`
- `POST /ai/patient-summary {consultationId}` → `{ summary{text,generatedAt}, disclaimer }`
- `POST /ai/extract {text,language:'en'|'hi'|'bn'}` → `{ extracted{symptoms[],duration,notes}, disclaimer }` (not saved)

**Referrals** · `POST /referrals {patientId,consultationId?,receivingFacilityId,department,reason,priority,notes?}` · `GET /referrals?status=` · `GET /referrals/:id` · `PATCH /referrals/:id/status {status,note?}`
(populated: `patient, referringFacility, receivingFacility, appointment`)

**Appointments** · `GET /appointments/slots?doctorId&date` → `{ slots:['09:00',…] }` · `POST /appointments {patientId?,doctorId,date,time,type,referralId?,reason?}` · `GET /appointments?status=` · `PATCH /appointments/:id {status}`

**Follow-ups** · `POST /followups {patientId,consultationId?,assignedHealthWorkerId,dueDate,reason,instructions?}` · `GET /followups?bucket=today|overdue|upcoming|completed|missed` · `PATCH /followups/:id {status,outcomeNote?}`. Each item includes a calculated `displayStatus` (PENDING + past date = OVERDUE).

**Facilities** · `GET /facilities?active=true` → `{ facilities[] }` · `GET /facilities/:id` → `{ facility, doctors[] }` · `POST` · `PUT`

**Users** · `GET /users?role=` (admin) · `POST /users` · `PUT /users/:id` · `PUT /users/:id/availability {availability[]}` · `GET /users/staff?role=DOCTOR|HEALTH_WORKER` → `{ users[] }`

**Dashboards**
- `GET /dashboard/doctor` → `{ todaysConsultations, queue[], highPriority[], pendingReferrals[], upcomingFollowUps[] }`
- `GET /dashboard/healthworker` → `{ counts{today,overdue,upcoming,completed}, followUps{today[],overdue[],upcoming[],completed[]}, drafts[] }`
- `GET /dashboard/patient` → `{ upcomingAppointments[], activeReferrals[], pendingFollowUps[], notifications[] }`
- `GET /dashboard/admin` → `{ totals{patients,consultations,todaysConsultations,pendingReferrals,completedReferrals,pendingFollowUps,completedFollowUps,facilities,doctors,healthWorkers}, referralsByStatus{}, appointmentsByStatus{}, followUpsByStatus{}, consultationsPerDay[{date,count}], facilityStats[{_id,name,type,doctors,healthWorkers,consultations,referralsSent,referralsReceived}] }`
- `GET /dashboard/audit-logs` → `{ logs[{createdAt,user{name},role,action,entityType}] }`

**Notifications** · `GET /notifications` · `PATCH /notifications/:id/read` · `PATCH /notifications/read-all`

## Safety rules built into the UI
- Every AI result shows the required disclaimer.
- The health worker must tick "I have reviewed the AI output" and picks the queue priority themselves.
- Voice/text extraction is only a suggestion; nothing is saved until the health worker confirms and submits the form.
- The doctor screen shows the AI summary beside the original patient record.
- The doctor's decision form is separate from AI output.
