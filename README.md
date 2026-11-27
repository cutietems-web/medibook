# MediBook — Doctor Appointment Booking System

A frontend school assignment. HTML, CSS and vanilla JavaScript,
with browser LocalStorage for saving user data and appointments.
No backend and no database. Data stays in this browser and
remains available after refreshing or closing the browser.

Phase 1 built the project structure and landing page. Phase 2
added the reusable LocalStorage data layer (`js/storage.js`),
the 9 demo accounts, doctor schedules and appointment status.
Phase 3 adds the full authentication system: validation, role
redirects, session persistence, logout and dashboard protection.
Phase 4 builds the Doctor Dashboard: the logged-in doctor sees
only their own appointments, with working Accept / Reject /
Complete actions, a weekly calendar, availability, fee and
profile editing. Phase 5 builds the Patient Dashboard and the
booking system: browse and search doctors, view profiles and
fees, pick a date and a free time slot, and book — with all the
booking rules enforced in LocalStorage.

## Project structure

```
phase1/
├── index.html                  # Landing page
├── login.html                  # Login page
├── register.html               # Register page (Doctor or Patient only)
├── doctor-dashboard.html       # Doctor Dashboard
├── patient-dashboard.html      # Patient Dashboard
├── admin-dashboard.html        # Admin Dashboard
├── admin-doctors.html          # Admin — Manage Doctors page
├── admin-patients.html         # Admin — Manage Patients page
├── admin-appointments.html     # Admin — Manage Appointments page
├── admin-settings.html         # Admin — Settings page
├── doctor-profile.html         # Doctor profile preview (patients)
├── doctor-settings.html        # Doctor — Settings page
├── patient-browse.html         # Patient — Browse Doctors page
├── patient-appointments.html   # Patient — My Appointments page
├── patient-history.html        # Patient — Appointment History page
├── patient-settings.html       # Patient — Settings page
├── css/
│   └── style.css               # Shared stylesheet — white, light blue,
│                               #   navy blue and subtle green, responsive
├── js/
│   ├── storage.js              # LocalStorage layer — keys, load/save,
│   │                           #   sample data, idempotent seeding
│   ├── auth.js                 # Login session helpers, Book Appointment redirect
│   ├── appointments.js         # Appointment data helpers (read / filter)
│   ├── doctor.js               # Doctor dashboard helpers
│   ├── patient.js              # Patient helpers — search doctors, specialties
│   ├── admin.js                # Admin helpers — overview counts
│   └── main.js                 # Shared UI — navigation, doctor cards,
│                               #   search, Book Appointment, demo notices
└── README.md                   # This file
```

## Landing page

- Website logo and navigation (Home, Search Doctors, Doctors,
  Services, About, How It Works, Login, Register)
- Hero section with a **Book Appointment** button. If you are not
  logged in, it takes you to the login page; logged-in users go
  to the patient dashboard. Registration is linked from login.
- Search doctors section — search by name or specialty, results
  update as you type
- Featured doctors — 3 sample doctors
- How it works — 3 steps
- Services — General Consultation, Cardiology, Paediatrics,
  Dermatology, Gynaecology, Orthopaedics
- About section
- Footer with contact information — address, phone, email, hours

## LocalStorage

Keys (all under `medibook_*`, see `js/storage.js`):

- `medibook_users` — registered users (9 demo accounts, plus any you register)
- `medibook_session` — current login session (user id, name, email, role — no password)
- `medibook_doctors` — 6 sample doctor profiles
- `medibook_patients` — 4 sample patient profiles
- `medibook_appointments` — 5 sample appointments, each with a status
- `medibook_schedules` — 27 doctor schedule entries (one per working day)

Seeding only writes when a key has nothing stored yet, so
reloading the site never duplicates the sample data. Data is
stored in this browser only — it is not shared with other
browsers or devices, and it is not real secure authentication.

## Phase 2 — LocalStorage data management

## Phase 3 — Authentication

`js/auth.js` is the authentication layer. All user data still
lives in `js/storage.js` — `auth.js` never reads or writes
LocalStorage keys directly.

**Registration** (`register.html`): full name, email, password,
confirm password, role (Doctor or Patient only). Admin accounts
cannot be created through public registration.

**Login** (`login.html`): email and password.

**Validation:** every field is required; the email must look like
an email address; the password needs at least 8 characters;
registration checks that the passwords match and that the email
is not already registered. Friendly error messages appear under
the form; success shows a green "Welcome back, …!" or
"Account created — welcome to MediBook, …!" message before the
redirect.

**Session:** the logged-in user is saved in LocalStorage
(`medibook_session`, without the password), so refreshing the
page keeps you logged in. The sidebar on every dashboard shows
"Signed in as … (Role)", and the landing page shows a
My Dashboard button instead of Login / Register while you are
logged in.

**Logout:** the Log Out button in every dashboard sidebar clears
the session and returns to the home page. (The old Log Out link
only went to the home page without clearing the session — it has
been replaced.)

**Redirects by role:** Admin → `admin-dashboard.html`,
Doctor → `doctor-dashboard.html`, Patient → `patient-dashboard.html`.
After login, a `?next=…` page you originally asked for is honoured
only when your role is allowed to open it.

**Dashboard protection:** every dashboard and sub-page carries
`data-role="admin|doctor|patient"` on its `<body>`, and `main.js`
runs the guard on page load. Logged-out visitors are sent to
`login.html?next=<page>`; a user with the wrong role is sent to
their own dashboard. Cross-role dashboard links were removed
from the sidebars. Honest note: a frontend check cannot stop a
determined user from reading data stored in their own browser —
it keeps honest navigation honest. Real protection needs a server.


`js/storage.js` is the reusable data layer. Every other script
uses it; no page talks to LocalStorage directly.

**Data structure (all JSON):**

- User — `{ id, name, email, password, role, profileId, registrationDate }`
  with `role` one of `admin`, `doctor` or `patient`
- Doctor profile — `{ id, userId, name, specialty, experience, location, fee, rating, available, email }`
- Patient profile — `{ id, userId, name, email, phone, lastVisit }`
- Appointment — `{ id, patientId, doctorId, patient, patientEmail, doctor, date, time, reason, status, createdAt }`
  with `status` one of `Pending`, `Confirmed`, `Completed`, `Cancelled`
- Schedule entry — `{ id, doctorId, day, startTime, endTime, available }`
- Session — `{ id, name, email, role, profileId }` (no password stored)

**Reusable functions** (all on `window.MediBookStorage`):
`getAll / saveAll / getById / addItem / updateItem / deleteItem` for
any collection, plus named helpers for each one — `getUsers`,
`getUserByEmail`, `addUser`, `updateUser`, `deleteUser`, and the
same for doctors, patients, appointments and schedules,
`updateAppointmentStatus`, `getScheduleForDoctor`,
`getAppointmentsForPatient / ForDoctor`, `getSession / setSession /
clearSession`, and `resetDemoData`.

**Demo accounts** — all with password `Demo123!`:

| Role | Name | Email |
| --- | --- | --- |
| Admin | Ngozi Eze | admin1@medibook.test |
| Admin | Olumide Ade | admin2@medibook.test |
| Admin | Chioma Okonkwo | admin3@medibook.test |
| Doctor | Dr. Adaeze Okafor | doctor1@medibook.test |
| Doctor | Dr. Chidi Eze | doctor2@medibook.test |
| Doctor | Dr. Fatima Bello | doctor3@medibook.test |
| Patient | Temitope Faith | patient1@medibook.test |
| Patient | Amina Yusuf | patient2@medibook.test |
| Patient | John Obi | patient3@medibook.test |

On the login page, click a demo account to fill the form with it.
Logging in takes you to that role's dashboard. Registering a new
account (Doctor or Patient only) saves the user and a matching
profile, and logs you in.

**Reset demo data:** on the login page, click **Reset demo data**.
It deletes all MediBook data in this browser — including accounts
you registered — and re-seeds the 9 demo accounts and sample data.
Use it when your test data gets messy. You can also run
`MediBookStorage.resetDemoData()` in the browser console.

**Safety:** loading a key that is missing, corrupted or the wrong
shape returns a safe fallback instead of crashing, and a corrupted
collection is re-seeded from the sample data. Demo accounts are
added only when no user with that email exists, so a registered
account is never overwritten and demo accounts are never duplicated.

### ⚠️ Security warning — school demo only

LocalStorage authentication is **not secure** and must never be
used for a real healthcare website. Passwords are stored in plain
text in the browser — anyone with the device or the browser's
developer tools can read them. There is no server to verify a
password, no encryption, no password hashing, no lockout and no
audit trail, and the data is not backed up or shared between
devices. Real medical records need a secure server, encrypted
storage, hashed passwords, proper access control and compliance
with data-protection law. **Never put real patient information
into this demo.**

## Phase 4 — Doctor Dashboard

`js/doctor.js` powers the Doctor Dashboard (`doctor-dashboard.html`).
The logged-in doctor's profile is found from their session
(`profileId`, falling back to the doctor record linked to their
user id) — and a non-doctor can never be mistaken for a doctor.

**Sections:** a welcome message with the doctor's name and today's
date, the doctor's profile card, and four statistics counted from
their own appointments only — Total, Today's, Pending and Completed.
Below that, a calendar-style schedule shows this week
(Monday–Sunday) with each day's working hours and appointments,
today highlighted. Then the patient appointment list.

**Each appointment shows:** patient name, patient email,
appointment date, appointment time, reason for the appointment
and status.

**Doctor actions (all functional, all saved to LocalStorage):**
Accept a pending appointment (→ Confirmed), Reject it
(→ Cancelled, after a confirmation), Mark a confirmed one as
Completed, and View Details (patient email and phone, date, time,
reason and status). Because there is one shared copy of the data
in LocalStorage, the patient sees the new status straight away in
My Appointments and Appointment History — both patient pages now
read their appointments live from LocalStorage instead of showing
fixed sample rows.

**Availability:** tick working days (Monday–Saturday) and set a
start and end time, then Save — the doctor's schedule entries in
`medibook_schedules` are replaced and the "Available" text on
their profile is updated.

**Profile and fee:** the Update Profile form edits name,
specialty, hospital, experience, email and consultation fee
(the fee is formatted as ₦ with thousands separators). The
Settings page (`doctor-settings.html`) edits the same profile
and saves the same way.

**Own appointments only:** every appointment is matched by
`doctorId` to the logged-in doctor. A doctor never sees another
doctor's appointments, and the View Details and action buttons
refuse an appointment that does not belong to them.

**Appointments now also carry** `reason` and `patientEmail`.
Sample appointments were updated, and older stored appointments
are filled in automatically on load (reason from the doctor's
specialty, email from the patient profile) without changing
anything else.

## Phase 5 — Patient Dashboard and Booking System

**Patient Dashboard** (`patient-dashboard.html`): a welcome message
with the patient's first name, live counts (upcoming appointments,
past appointments, doctors available), the patient's profile, the
Browse Doctors list, My Appointments and Appointment History —
all read live from LocalStorage.

**Browse doctors** (`patient-browse.html`): all registered doctors,
search by name, filter by specialty, consultation fee on every
card, and a View Profile link. **Doctor profiles**
(`doctor-profile.html?id=N`): fee, rating, experience, hospital,
available days and times read from the doctor's schedule, and a
Book Appointment button that opens the booking form with that
doctor already selected.

**Booking form** (on the Browse Doctors page): Select doctor,
Select appointment date, Select available time, Reason for
appointment. The date cannot be in the past (the date picker
blocks it too); the time dropdown only shows the doctor's free
30-minute slots for that weekday, with already-booked slots
removed; the doctor's fee and working days are shown under the
doctor dropdown. After booking, a confirmation message and a
booking summary appear, with a link to My Appointments.

**Booking rules** (enforced in `js/appointments.js` —
`bookAppointment`, used by the form, so the rules live in one
place): a doctor who is not working that weekday cannot be
booked; past dates are rejected; a taken time slot cannot be
booked again; a doctor cannot receive two appointments for the
same slot; duplicate bookings (same patient, doctor, date and
time) are blocked; a patient cannot have two appointments at
the same time. Every appointment is saved in LocalStorage with
a unique id and always carries the patient id and the doctor id.

**Statuses:** Pending, Accepted, Rejected, Completed, Cancelled.
A new booking starts as Pending. The doctor's Accept now sets
Accepted (the old "Confirmed" status was renamed, and older
stored appointments are migrated automatically) and Reject sets
Rejected. Patients cancel only their own Pending appointments
(a Cancel button appears next to them in My Appointments).

**Two-way visibility:** a new booking appears on the doctor's
dashboard the next time they open it, and a status change made
by the doctor shows in the patient's My Appointments and History
immediately, because both sides read the same LocalStorage data.

## Phase 6 — Admin Dashboard

**Admin Dashboard** (`admin-dashboard.html`): six live statistic
cards — Total Registered Users, Total Doctors, Total Patients,
Total Appointments, Pending Appointments and Completed
Appointments — counted from LocalStorage, plus the full list of
registered users and the full list of appointments on the same
page.

**Users** (on the dashboard): every registered user with name,
email, role and registration date. Search by name or email, and
filter by role (Admin / Doctor / Patient).

**Manage Doctors** (`admin-doctors.html`): a table of all doctors
with a View link to their profile, Edit and Remove buttons, and
an Add / Edit form (name, specialty, hospital, consultation fee,
experience, email). Adding a doctor also creates their login
account (demo password Demo123!) and a default working week,
Monday to Friday 09:00 – 16:00, so the new doctor can be booked
straight away. Editing saves the changed information.

**Removing a doctor** asks for confirmation first, naming the
doctor and how many upcoming appointments will be affected. It
deletes the doctor's profile, login account and schedule, and
cancels (does not delete) their upcoming appointments, so the
history is kept. No data is deleted anywhere without a
confirmation dialog.

**Manage Appointments** (`admin-appointments.html`, and the same
table on the dashboard): every appointment, filtered by doctor,
by patient and by status, with a Details button that shows the
patient, doctor, date, time, reason, status and when it was
booked.

**Manage Patients** (`admin-patients.html`): every patient with
email, phone and how many appointments they have, with search by
name or email. **Settings** (`admin-settings.html`): hospital
name, admin email and booking hours are saved in LocalStorage,
and Reset Demo Data restores the 9 demo accounts and sample data
(after a confirmation).

## Design — one design system for the whole site

`css/style.css` is the single design system for every page:
Inter typography (system fonts as fallback), a white / light
blue / navy palette with a green accent, consistent spacing on
an 8px scale, rounded cards with soft layered shadows, and
clear appointment status badges with a coloured dot (blue
Accepted, green Completed, amber Pending, red Cancelled or
Rejected).

- **Navigation:** sticky top bar on the landing and auth pages;
  on dashboards a navy sidebar that becomes a compact top bar
  with a horizontally scrolling nav row on mobile.
- **Doctor cards:** avatar with initials, specialty, fee and
  rating highlighted, available days, and View Profile / Book
  Appointment actions; cards lift slightly on hover.
- **Forms:** full-width inputs with a soft focus ring, role
  picker, and a booking form that stacks into one column on
  mobile. Tables scroll horizontally on small screens instead
  of breaking the layout.
- **States:** success notices are green with a check mark and
  slide in; errors are amber or red; empty tables and lists
  show a friendly empty state ("No appointments here yet",
  "No doctors found"); doctor grids show skeleton cards while
  they load. No page uses inline styles any more — spacing and
  widths come from small utility classes in the stylesheet.
- **Responsive:** desktop above 1024px, tablet 721–1024px,
  mobile up to 720px, small phones up to 480px, all with media
  queries in `css/style.css`.

Nothing about the data changed in this pass: the LocalStorage
keys, the 9 demo accounts and every feature work exactly as
before.

## How to run the project

No build step is needed. Keep the whole `phase1` folder together —
the pages link to each other with relative paths.

**Option A — open the file directly**

1. Open the `phase1` folder on your computer.
2. Double-click `index.html`.

**Option B — local server (recommended)**

From inside the `phase1` folder, run one of these, then open
http://localhost:8000 in your browser:

```bash
# Python 3
python3 -m http.server 8000

# or, if you have Node.js
npx serve .
```

## How to preview it on your device

**On the same computer:** use either option above.

**On your phone or tablet (same Wi-Fi as your computer):**

1. Start the local server with Option B on your computer.
2. Find your computer's local IP address (for example 192.168.1.5).
3. On your phone or tablet, open your browser and go to
   `http://192.168.1.5:8000` (use your own IP address, not this example).
4. The mobile menu button (☰) appears at the top; dashboards stack
   the sidebar above the content.

## Checklist to test

- [ ] Landing page loads: logo, nav, hero, Book Appointment button,
      search, featured doctors, How it works, Services, About, footer
      with contact information.
- [ ] **Book Appointment while logged out** — click it and confirm
      you are taken to the login page.
- [ ] **Search doctors** — type "Cardio" and confirm only the
      cardiologist shows; choose a specialty from the dropdown and
      confirm the list filters; clear it and confirm all 6 return.
- [ ] **Featured doctors** — 3 doctors load on the landing page.
- [ ] **Login / Register pages** — forms are present; Register offers
      Doctor or Patient only; submitting shows the Phase 1 demo notice.
- [ ] **Dashboards** — Admin, Doctor and Patient dashboards open from
      the nav demo links and from the login/register demo links.
- [ ] **Login with a demo account** — on the login page, click a
      demo account, then Login, and confirm you reach that role's
      dashboard (admin, doctor or patient). Try a wrong password
      and confirm it is rejected.
- [ ] **Validation** — try logging in with an empty email, a badly
      typed email and an empty password; try registering with an
      empty name, a short password (under 8 characters) and
      mismatched passwords. Each one should show a friendly error
      and no account should be created.
- [ ] **Dashboard protection** — log out, then type
      `admin-dashboard.html` in the address bar and confirm you
      are sent to the login page. Log in as a patient and try
      opening `admin-dashboard.html` or `doctor-dashboard.html`
      directly — confirm you are sent back to your own dashboard.
- [ ] **Stay logged in** — log in, refresh the page, and confirm
      you are still logged in and the sidebar shows your name.
      Click **Log Out** and confirm you return to the home page
      and the dashboards ask you to log in again.
- [ ] **Doctor dashboard** — log in as doctor2@medibook.test
      (Demo123!) and confirm you see "Welcome back, Dr. Chidi Eze",
      1 total appointment, 1 today and 1 pending — and no other
      doctor's appointments. Log in as doctor1 and confirm you see
      a different appointment (Temitope Faith, 27 Nov, Confirmed).
- [ ] **Accept / Reject / Complete** — as doctor2, Accept the
      pending appointment and confirm the count changes and the
      status becomes Confirmed. Log in as patient2 and confirm
      My Appointments now shows Confirmed.
- [ ] **Availability, fee and profile** — on the doctor dashboard,
      change the working days and times and save; change the
      consultation fee to 30000 and save; refresh and confirm both
      changes are still there.
- [ ] **Book an appointment** — log in as patient1@medibook.test
      (Demo123!), go to Browse Doctors, pick Dr. Adaeze Okafor,
      choose Monday 30 Nov 2026 and 09:00 AM, enter a reason and
      book. Confirm the confirmation message and summary appear.
- [ ] **Booking rules** — try booking the same slot again, a past
      date, and a Saturday for Dr. Adaeze Okafor (she does not work
      Saturdays). Each one should be refused with a friendly error.
- [ ] **Doctor sees it, patient sees the update** — log in as
      doctor1 and confirm the new appointment is on their dashboard.
      Accept it, then log in as patient1 and confirm My Appointments
      shows Accepted. Cancel a Pending appointment from My
      Appointments and confirm it becomes Cancelled.
- [ ] **Admin overview** — log in as admin1@medibook.test
      (Demo123!) and confirm the dashboard shows 9 users, 6 doctors,
      4 patients, 5 appointments, 1 pending and 2 completed.
- [ ] **Add and remove a doctor** — on Manage Doctors, add a doctor
      and confirm they appear in the list and can log in with the
      demo password. Remove them and confirm the confirmation dialog
      appears and their appointments are cancelled, not deleted.
- [ ] **Filter appointments** — on Manage Appointments, filter by
      Dr. Adaeze Okafor (1 appointment), by Temitope Faith (2
      appointments) and by Completed (2 appointments). Open Details
      on one appointment.
- [ ] **Register a new account** — register as a Patient, confirm
      you are logged in, refresh the page and confirm you are
      still logged in. Register with an existing email and confirm
      it is rejected.
- [ ] **LocalStorage** — open the browser's developer tools, look at
      Application → Local Storage, and confirm `medibook_users`,
      `medibook_doctors`, `medibook_patients`, `medibook_appointments`,
      `medibook_schedules` and `medibook_session` are there after
      the first visit. Refresh the page and confirm the sample data
      is not duplicated and your registered account is still there.
- [ ] **Reset demo data** — click **Reset demo data** on the login
      page and confirm the 9 demo accounts are available again and
      any account you registered is gone.
- [ ] **Responsive design** — resize the browser, then open on a phone:
      the top nav collapses to a menu button and dashboard sidebars
      stack above the content.
- [ ] **No backend** — search the code for `fetch(`, a server URL or
      a database connection: there is none.

## What is NOT in this phase

- The full booking system (creating / changing / cancelling
  appointments from the UI — the data helpers for it are ready
  in `js/storage.js` and `js/appointments.js`)
- The 9 demonstration accounts (those come in Phase 2, per the master instructions)

## Next step

Wait for approval before starting the next phase.
