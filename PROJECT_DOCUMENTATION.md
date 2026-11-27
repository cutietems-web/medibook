# Design and Implementation of a Doctor Appointment Booking System

**A Frontend Academic Prototype**

| | |
|---|---|
| Student name | *(Your name here)* |
| Matric number | *(Your matric number here)* |
| Department | Cybersecurity |
| Level | 200 Level |
| Date | November 2026 |

> **Important note:** MediBook, the system described in this document, is a **frontend academic prototype** built for a school assignment. It is **not** a real healthcare system and it is **not secure enough for real patient data**. It has no backend server and no real database. Everything it stores lives in the web browser only. This is explained in full in Section 11 (Limitations).

---

## 1. Introduction

Going to the hospital used to mean travelling there in person, joining a queue, and hoping the doctor you wanted to see was available. In many clinics, appointments are still written in paper notebooks or handled by phone calls. This causes long waiting times, double bookings, lost records, and a lot of stress for both patients and hospital staff.

A Doctor Appointment Booking System solves this problem by letting patients find a doctor, check when the doctor is free, and book an appointment from a computer or a phone — without travelling to the hospital first.

This project, called **MediBook**, is a web application that does exactly that. A patient can register, log in, browse doctors by name or specialty, see consultation fees and free time slots, and book an appointment. A doctor can log in and see only their own appointments, accept or reject them, and manage their working days. An administrator can log in and manage the whole system: users, doctors, patients, and appointments.

MediBook is built with only four technologies: **HTML, CSS, JavaScript, and the browser's LocalStorage**. There is no backend server, no PHP, no Node.js, and no external database. All data is stored in the browser on the user's own computer. This makes the project simple to build, easy to run, and ideal for learning how a real booking system works — while keeping the honest warning that it is a learning prototype, not a production medical system.

This document explains the problem, what the system was built to do, how it was built, what it can do, how it was tested, and where its limits are.

---

## 2. Problem Statement

In many hospitals and clinics, especially smaller ones, booking an appointment is still a manual process. The problems with the manual process are:

1. **Long queues and wasted time.** Patients travel to the hospital just to ask whether a doctor is available, then wait in line to book.
2. **Double booking.** When two staff members write in the same paper book, or when a phone booking and a walk-in booking happen at the same time, one doctor can be given two patients for the same time slot.
3. **Lost or damaged records.** Paper appointment books can be misplaced, torn, or damaged by water. When the book is lost, the record of every appointment is lost with it.
4. **No easy way to search.** Finding a doctor by specialty, or checking which doctors are free on a particular day, means flipping through pages by hand.
5. **No record for the patient.** After booking by phone, the patient has nothing to show — no confirmation, no reminder, and no easy way to check whether the appointment was accepted or cancelled.
6. **Poor communication.** When a doctor is unavailable or an appointment is cancelled, there is no simple way to inform the patient.

These problems waste time, cause frustration, and can even delay medical care. A simple, well-organised booking system — even a small one — removes most of them: bookings are checked automatically, records are stored safely in one place, and both doctors and patients can see the same up-to-date information.

---

## 3. Aim and Objectives

### 3.1 Aim

The aim of this project is to design and implement a simple, user-friendly Doctor Appointment Booking System that allows patients to book appointments with doctors online, and allows doctors and administrators to manage those appointments — using only frontend web technologies and browser storage.

### 3.2 Objectives

1. To design a clean and professional medical website with a landing page, login and registration pages, and three separate dashboards (Admin, Doctor, and Patient).
2. To implement a user registration and login system with three roles — Admin, Doctor, and Patient — where each role is redirected to its own dashboard and cannot access another role's dashboard.
3. To allow patients to browse doctors, search by name, filter by specialty, view consultation fees and available time slots, and book appointments.
4. To enforce booking rules automatically: no booking in the past, no booking when the doctor is unavailable, no double booking of the same time slot, and no duplicate bookings.
5. To allow doctors to view only their own appointments, accept or reject them, mark them as completed, and update their availability, consultation fee, and profile.
6. To allow administrators to view statistics, manage users and doctors, and view and filter all appointments.
7. To store all data (users, profiles, appointments, schedules, and sessions) in the browser's LocalStorage, using JSON, with reusable functions and safe handling of missing or damaged data.
8. To test the system thoroughly and document its limitations honestly, especially the security limits of storing data in the browser.

---

## 4. Scope of the Project

### 4.1 What the project covers

- **Three user roles:** Admin, Doctor, and Patient, each with its own dashboard.
- **Registration and login:** patients and doctors can register; admins cannot be created through public registration.
- **Doctor browsing:** search by name, filter by specialty, view doctor profiles, fees, and availability.
- **Appointment booking:** patients pick a doctor, a date, and a free 30-minute time slot, and give a reason for the visit.
- **Appointment management:** doctors accept, reject, or complete appointments; patients cancel their own pending appointments; admins view and filter all appointments.
- **Doctor management:** the admin can add, edit, and remove doctors.
- **Responsive design:** the website works on desktop computers, tablets, and mobile phones.

### 4.2 What the project does NOT cover

- **No backend server and no real database.** There is no server-side code, so data is not shared between different computers or browsers.
- **No real payment system.** Consultation fees are displayed only; no money is collected.
- **No email or SMS notifications.** The system shows messages on the screen but does not send real emails or text messages.
- **No real patient medical records.** The system stores only appointment information (names, dates, times, reasons), not medical history or test results.
- **No real security.** Passwords are stored as plain text in the browser. This is acceptable for a school demonstration, but it must never be used with real patient data.

---

## 5. System Requirements

### 5.1 Functional requirements

These are the things the system **must do**:

| No. | Requirement |
|-----|-------------|
| FR1 | Users can register with full name, email, password, and role (Doctor or Patient). |
| FR2 | Users can log in with email and password, stay logged in after refreshing the page, and log out. |
| FR3 | Each user is redirected to the correct dashboard for their role, and cannot open another role's dashboard by typing its address. |
| FR4 | Patients can browse all doctors, search by name, and filter by specialty. |
| FR5 | Patients can view a doctor's profile, consultation fee, and available days and times. |
| FR6 | Patients can book an appointment by choosing a doctor, a date, a free time slot, and a reason. |
| FR7 | The system blocks past dates, unavailable doctors, taken time slots, and duplicate bookings. |
| FR8 | Patients can view upcoming appointments and appointment history, and cancel their own pending appointments. |
| FR9 | Doctors see only their own appointments and can accept, reject, complete, and view the details of each one. |
| FR10 | Doctors can set their working days and times, edit their consultation fee, and update their profile. |
| FR11 | Admins can view system statistics, search all users, add, edit, and remove doctors, and filter all appointments. |
| FR12 | The admin must confirm before any data is deleted. |
| FR13 | All data is saved in LocalStorage and survives refreshing or closing the browser. |

### 5.2 Non-functional requirements

These describe **how well** the system should work:

- **Usability:** the interface should be simple enough for a first-time user to book an appointment without instructions.
- **Responsiveness:** the layout should adjust cleanly to desktop, tablet, and mobile screen sizes.
- **Performance:** pages should load quickly, with no server to wait for.
- **Consistency:** all three dashboards should share the same colours, buttons, cards, and badges.
- **Reliability:** if stored data is missing or damaged, the system should recover with the demo data instead of crashing.
- **Security (within the limits of a demo):** passwords are never shown on screen, and role checks prevent one user from opening another role's pages. The system is honest that this is not real security — see Section 11.

### 5.3 Hardware and software requirements

| Item | Requirement |
|------|-------------|
| Computer | Any computer, tablet, or phone that can run a modern web browser |
| Web browser | Google Chrome, Mozilla Firefox, Microsoft Edge, or Safari (recent version) |
| Internet | Only needed once, to load the Inter font from Google Fonts; the system itself works offline afterwards |
| Server | None — the files can be opened from a local folder or any static host |
| Storage | The browser's LocalStorage (about 5 MB is more than enough) |

---

## 6. Technologies Used

| Technology | What it is | What it does in this project |
|------------|------------|------------------------------|
| **HTML5** | The standard language for building the structure of web pages. | Builds every page: the landing page, login, registration, doctor profiles, and the three dashboards. |
| **CSS3** | The language for styling web pages — colours, spacing, layout, and responsiveness. | Provides the whole design system in one file (`css/style.css`): the medical colour scheme, rounded cards, soft shadows, status badges, the sidebar, and media queries for mobile, tablet, and desktop. |
| **JavaScript** | The programming language that runs in the browser and makes pages interactive. | Handles login and registration, protects dashboards by role, generates time slots, checks booking rules, renders live data, and saves everything through the storage layer. |
| **LocalStorage** | A small storage area built into every modern browser that saves data as text, even after the browser is closed. | Acts as the project's database. Users, doctor and patient profiles, appointments, schedules, settings, and the login session are all stored here as JSON. |
| **JSON** | JavaScript Object Notation — a simple text format for storing structured data. | Every record (for example, an appointment with its patient, doctor, date, time, and status) is saved as a JSON object. |

### Why these technologies were chosen

- They need **no installation and no server**, so the project runs on any computer with a browser.
- They are the **foundation of all web development**, so the project teaches skills that apply to every larger system.
- They keep the project **fully frontend**, which matches the assignment: a school prototype, not a production system.

---

## 7. System Features

### 7.1 Features for all users

- A professional landing page with a welcome section, doctor search, featured doctors, how it works, services, and contact information.
- Login and registration with friendly error and success messages.
- Demo accounts for testing (see Section 8.4), with one-click login on the login page.
- A "Reset demo data" button that restores the original demo accounts and sample data.

### 7.2 Patient features

- Personal dashboard with a welcome message, live counts (upcoming appointments, past appointments, doctors available), and profile.
- Browse all doctors, search by name, filter by specialty.
- View doctor profiles, consultation fees, ratings, and available days and times.
- Book an appointment (doctor, date, free time slot, reason) with a confirmation message and summary.
- View upcoming appointments and appointment history with colour-coded status badges.
- Cancel a pending appointment.

### 7.3 Doctor features

- Personal dashboard with a welcome message, the doctor's name and today's date.
- Statistics: total appointments, today's appointments, pending appointments, completed appointments.
- A weekly calendar (Monday to Sunday) showing working hours and appointments, with today highlighted.
- A patient appointment list showing patient name, email, date, time, reason, and status.
- Accept, reject, mark as completed, and view the details of each appointment.
- Set available working days and time slots, edit the consultation fee, and update the profile.

### 7.4 Admin features

- Dashboard with six live statistics: total users, total doctors, total patients, total appointments, pending appointments, and completed appointments.
- View all registered users, search by name or email, and filter by role.
- View all patients with their contact details and number of appointments.
- Add a new doctor (which also creates the doctor's login account and a default working week), edit doctor information, and remove a doctor.
- View all appointments and filter by doctor, by patient, and by status.
- View the full details of any appointment.
- Save admin settings (hospital name, admin email, booking hours).
- A confirmation dialog always appears before anything is deleted.

### 7.5 Appointment statuses

Every appointment has one of five statuses, shown as a coloured badge:

| Status | Colour | Meaning |
|--------|--------|---------|
| Pending | Amber | The patient has booked; the doctor has not answered yet. |
| Accepted | Blue | The doctor has accepted the appointment. |
| Rejected | Red | The doctor has rejected the appointment. |
| Completed | Green | The appointment has taken place. |
| Cancelled | Red | The appointment was cancelled by the patient or by the admin. |

---

## 8. Description of the Three User Interfaces

All three dashboards share one design system: the same navy sidebar, the same white cards with soft shadows, the same buttons, and the same status badges. The sidebar always shows who is signed in, the navigation for that role, and a Log Out button.

### 8.1 The Admin interface

The Admin Dashboard is the control centre of the system. At the top are six statistic cards: total registered users, total doctors, total patients, total appointments, pending appointments, and completed appointments. Below them is a table of all registered users with a search box (search by name or email) and a role filter. Below that is a table of all appointments, with filters for doctor, patient, and status, and a Details button that opens the full appointment information.

From the sidebar, the admin can open **Manage Doctors** (a table of all doctors with View, Edit, and Remove buttons, plus a form to add a new doctor), **Manage Patients** (all patients with a search box), **Manage Appointments** (the full appointment table with filters), and **Settings** (hospital name, admin email, booking hours, and Reset Demo Data).

### 8.2 The Doctor interface

The Doctor Dashboard shows only the logged-in doctor's own work. At the top is a welcome message with the doctor's name and today's date, plus a profile card. Four statistic cards show total, today's, pending, and completed appointments. A weekly calendar shows the doctor's working hours and appointments for each day, with today highlighted. Below is the patient appointment list: each appointment card shows the patient name, email, date, time, reason, and status, with buttons to Accept, Reject, Mark as Completed, or View Details.

The doctor can also set available working days and start/end times, edit the consultation fee, and update their profile (name, specialty, location, experience, email). The same profile form is available on the doctor's Settings page.

### 8.3 The Patient interface

The Patient Dashboard welcomes the patient by first name and shows three live counts: upcoming appointments, past appointments, and doctors available. It also shows the patient's profile, the Browse Doctors list, My Appointments, and Appointment History.

The **Browse Doctors** page has a search bar, a specialty filter, and a card for each doctor with their photo initials, specialty, experience, hospital, consultation fee, rating, and available days. Each card has a View Profile button and a Book Appointment button. The booking form sits on the same page: the patient selects a doctor, picks a date (past dates are blocked), chooses from the free 30-minute time slots for that day, enters a reason, and books. A confirmation message and a booking summary appear after booking.

**My Appointments** shows upcoming appointments with their status and a Cancel button on pending ones. **Appointment History** shows finished appointments (completed, cancelled, rejected).

### 8.4 Demo accounts for testing

The system comes with 9 demo accounts — 3 admins, 3 doctors, and 3 patients — all using the password `Demo123!`:

| Role | Email | Name |
|------|-------|------|
| Admin | admin1@medibook.test | Ngozi Eze |
| Admin | admin2@medibook.test | Olumide Ade |
| Admin | admin3@medibook.test | Chioma Okonkwo |
| Doctor | doctor1@medibook.test | Dr. Adaeze Okafor (Cardiologist) |
| Doctor | doctor2@medibook.test | Dr. Chidi Eze (Paediatrician) |
| Doctor | doctor3@medibook.test | Dr. Fatima Bello (Dermatologist) |
| Patient | patient1@medibook.test | Temitope Faith |
| Patient | patient2@medibook.test | Amina Yusuf |
| Patient | patient3@medibook.test | John Obi |

The system also starts with 6 doctor profiles, 4 patient profiles, 5 sample appointments, and 27 schedule entries. Demo accounts are added only when they do not already exist, so reloading the site never duplicates them and never overwrites accounts a user has registered.

---

## 9. LocalStorage Implementation

### 9.1 What is LocalStorage?

LocalStorage is a small key-value store built into every modern web browser. A website can save text under a named key, and the text stays saved even after the browser is closed and the computer is restarted. Each website gets its own separate storage, and each browser on the same computer has its own copy. LocalStorage can only store strings, so JavaScript objects are converted to text with `JSON.stringify()` when saving, and converted back with `JSON.parse()` when reading.

### 9.2 Storage keys

All MediBook data lives under keys that start with `medibook_`:

| Key | What it stores |
|-----|---------------|
| `medibook_users` | All registered users (admins, doctors, patients) |
| `medibook_session` | The currently logged-in user (without their password) |
| `medibook_doctors` | Doctor profiles |
| `medibook_patients` | Patient profiles |
| `medibook_appointments` | All appointments, with their status |
| `medibook_schedules` | Doctor availability (working day and time slots) |
| `medibook_settings` | Admin settings (hospital name, admin email, booking hours) |

### 9.3 Data structure

Every record is a JSON object. For example, a user record looks like this:

```json
{
  "id": "user-1",
  "name": "Temitope Faith",
  "email": "patient1@medibook.test",
  "password": "Demo123!",
  "role": "patient",
  "profileId": 1,
  "registrationDate": "2026-11-27"
}
```

An appointment record looks like this:

```json
{
  "id": "appt-1",
  "patientId": 1,
  "doctorId": 1,
  "patient": "Temitope Faith",
  "doctor": "Dr. Adaeze Okafor",
  "patientEmail": "patient1@medibook.test",
  "date": "27 Nov 2026",
  "time": "10:00 AM",
  "reason": "Heart check-up and blood pressure review",
  "status": "Accepted",
  "createdAt": "2026-11-26"
}
```

A doctor profile looks like this:

```json
{
  "id": 1,
  "userId": "user-4",
  "name": "Dr. Adaeze Okafor",
  "specialty": "Cardiologist",
  "experience": "12 years experience",
  "location": "Lagos General Hospital",
  "fee": "₦25,000",
  "rating": 4.9,
  "available": "Monday – Friday, 09:00 – 16:00",
  "email": "doctor1@medibook.test"
}
```

### 9.4 The reusable data layer (`js/storage.js`)

All reading and writing goes through one file, `js/storage.js`, so that no page talks to LocalStorage directly. It provides:

- **Safe loading and saving:** if a key is missing, empty, or contains damaged (corrupted) data, the system recovers with the default value instead of crashing.
- **Generic CRUD functions:** `getAll`, `saveAll`, `getById`, `addItem`, `updateItem`, and `deleteItem` work for any collection.
- **Named helpers:** `getUsers`, `addUser`, `getDoctors`, `updateDoctor`, `getAppointmentsForDoctor`, `getScheduleForDoctor`, `updateAppointmentStatus`, and others, so each page uses short, readable calls.
- **Safe seeding:** demo accounts and sample data are written only when the required data does not already exist, and demo accounts are added only when no user with that email exists — so data is never overwritten and never duplicated.
- **Session handling:** the logged-in user is saved without their password, so the user stays logged in after refreshing the page.
- **Reset function:** `resetDemoData()` clears all MediBook keys and restores the original demo data, for testing.

### 9.5 How booking uses LocalStorage

When a patient books an appointment, the function `bookAppointment()` in `js/appointments.js` checks every rule first (is the date in the past? is the doctor working that day? is the time slot free? has this patient already booked it? does the patient already have an appointment at that time?), and only then saves the new appointment with a unique ID, the patient ID, the doctor ID, and the status `Pending`. Because the doctor's dashboard reads the same LocalStorage data, the new appointment appears on the doctor's dashboard immediately. When the doctor accepts it, the status is updated in the same stored record, so the patient sees `Accepted` in My Appointments straight away.

### 9.6 Project file structure

```
phase1/
├── index.html                  Landing page
├── login.html                  Login page
├── register.html               Registration page
├── doctor-profile.html         Public doctor profile (?id=N)
├── admin-dashboard.html        Admin overview, users, appointments
├── admin-doctors.html          Manage doctors
├── admin-patients.html         Manage patients
├── admin-appointments.html     Manage appointments
├── admin-settings.html         Admin settings
├── doctor-dashboard.html       Doctor overview, calendar, appointments
├── doctor-settings.html        Doctor profile settings
├── patient-dashboard.html      Patient overview and appointments
├── patient-browse.html         Browse doctors and booking form
├── patient-appointments.html   My appointments
├── patient-history.html        Appointment history
├── patient-settings.html       Patient profile settings
├── css/
│   └── style.css               The whole design system
├── js/
│   ├── storage.js              LocalStorage data layer
│   ├── auth.js                 Login, registration, role protection
│   ├── appointments.js         Booking rules and time slots
│   ├── doctor.js               Doctor dashboard logic
│   ├── patient.js              Patient dashboard and booking form
│   ├── admin.js                Admin dashboard logic
│   └── main.js                 Shared UI: navigation, doctor cards
└── README.md                   Developer notes and test checklist
```

---

## 10. System Testing

Testing was done in three ways: checking the JavaScript files for syntax errors, serving the site and confirming every page loads, and running automated checks in Node.js with a simulated browser storage. The table below summarises the main tests and their results. All tests passed.

### 10.1 Test summary

| Area | What was tested | Result |
|------|----------------|--------|
| **Syntax and serving** | Every JavaScript file passes `node --check`; every page and file returns HTTP 200 from a local server | Passed |
| **Data layer** | Seeding twice does not duplicate demo accounts; a registered user survives a reload; corrupted data recovers safely | Passed |
| **Authentication (31 checks)** | Required fields, email format, password length, passwords matching, unique email, admin blocked from public registration, wrong password rejected, session kept after refresh, logout clears the session, wrong-role dashboard access redirected | Passed |
| **Doctor dashboard** | Doctor sees only their own appointments; accept, reject, and complete update LocalStorage and show to the patient; availability and fee changes save | Passed |
| **Booking rules (33 checks)** | 14 free Monday slots for Dr. Adaeze Okafor; duplicate booking, taken slot, past date, unavailable day, empty reason, invalid time, and patient time clash all blocked; doctor sees the new booking; cancel rules enforced; a cancelled slot becomes free again | Passed |
| **Admin dashboard (37 checks)** | Statistics counted correctly (9 users, 6 doctors, 4 patients, 5 appointments, 1 pending, 2 completed); user search by name and email; role filter; add doctor creates a login account; edit fee saves; remove doctor cancels (not deletes) their appointments; filters by doctor, patient, and status; settings save; reset restores demo data | Passed |
| **Responsive design** | Layout checked at desktop, tablet, and mobile widths; sidebar becomes a top bar on mobile; tables scroll instead of breaking | Passed |

### 10.2 Bugs found and fixed during testing

| Bug | Fix |
|-----|-----|
| A corrupted (non-array) stored collection was not re-seeded. | Seeding now also runs when stored data is damaged, not only when it is missing. |
| Time slots were formatted as "9:00 AM" instead of "09:00 AM", so they never matched booked slots. | Hours are now padded to two digits, so taken slots are correctly recognised. |
| The browse search tried to call a doctor-card function that did not exist. | The card rendering function is now shared properly between the two scripts. |
| A patient whose profile number matched a doctor's number could be mistaken for that doctor. | The role is now checked first, before any profile is loaded. |

At the end of testing, **no errors remained**. Every feature in Section 7 was verified working.

---

## 11. Limitations

This section is important, especially for a Cybersecurity student. MediBook is a learning prototype, and its limits must be stated honestly.

1. **Passwords are stored as plain text.** Anyone who opens the browser's developer tools can read every password in LocalStorage. Real systems must hash passwords (for example with bcrypt) on a server, and never store them in readable form.
2. **There is no server, so there is no real authentication.** The login check and the role check both run in the user's own browser. A determined user can open developer tools, read or change the stored data, and bypass the role protection. Real protection must happen on a server the user cannot control.
3. **Data is not shared.** LocalStorage lives in one browser on one device. A booking made on a phone does not appear on a computer, and two users cannot see each other's data. A real system needs a central database and an API.
4. **Data can be lost or changed easily.** Clearing browser data deletes every appointment. There is no backup, no audit trail, and no way to know who changed what.
5. **No encryption.** Appointment data sits in the browser as readable text. Real medical data must be encrypted, both in storage and while travelling over the network, and handled under data-protection law (for example, the Nigeria Data Protection Regulation).
6. **No real notifications.** The system cannot send emails or SMS messages, so patients receive no reminders.
7. **No payment handling.** Fees are shown for information only.
8. **Not suitable for real patient data.** Because of points 1–5, this system must never be used with real patients. It is a demonstration of how booking logic and interfaces work.

### What a real version would need

A production version would add a backend server and a real database (for example PostgreSQL), password hashing, server-side login sessions, role checks on the server, encrypted connections (HTTPS), data backups, an audit log, and proper compliance with health-data and privacy law. Those additions are listed as future work in Section 12.

---

## 12. Conclusion

This project designed and implemented MediBook, a Doctor Appointment Booking System, using only HTML, CSS, JavaScript, and browser LocalStorage. It provides a landing page, login and registration, and three complete dashboards for admins, doctors, and patients. Patients can find doctors, check fees and free time slots, and book appointments under rules that prevent past bookings, double bookings, and duplicate bookings. Doctors can manage their own appointments, availability, and fees. Admins can manage users, doctors, and all appointments, with confirmation before any deletion. All data is stored in the browser as JSON, with a reusable data layer, safe seeding, and recovery from damaged data.

Testing confirmed that the system works as designed: authentication checks, booking rules, doctor and admin actions, and responsive layout all passed, and the bugs found during testing were fixed. The project also taught an important lesson for a Cybersecurity student: a system that looks complete can still be insecure. Storing passwords in plain text and checking roles only in the browser is acceptable for a classroom demonstration, but it is not real security — and knowing the difference is part of the learning.

### Future work

- Add a backend server and a real database so data is shared and backed up.
- Replace plain-text passwords with hashed passwords and proper server-side login.
- Enforce roles on the server, not only in the browser.
- Add email and SMS reminders for appointments.
- Add online payment for consultation fees.
- Add a rating and review system for doctors.

MediBook achieves its aim: it shows, in a working prototype, how a doctor appointment booking system is designed, built, tested — and where its limits lie.

---

*End of documentation — MediBook, November 2026.*
