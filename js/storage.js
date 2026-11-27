/* ============================================================
   MediBook — js/storage.js
   The LocalStorage data layer for the whole project.

   Everything the site saves lives here, under one set of keys,
   as JSON (JSON.stringify when saving, JSON.parse when reading).
   Every other script reads and writes through the reusable
   functions below — no page talks to localStorage directly.

   Stored collections:
     medibook_users        registered users (all roles)
     medibook_session      the currently logged-in user (or none)
     medibook_doctors      doctor profiles
     medibook_patients     patient profiles
     medibook_appointments appointments, with a status
     medibook_schedules   doctor availability (day + time slots)
     medibook_settings    admin settings (hospital name, admin email, booking hours)

   Seeding is safe: demo data is written ONLY when the key has
   nothing stored yet, and demo accounts are added ONLY when no
   user with that email exists. Loading the site many times never
   overwrites your data and never duplicates the demo accounts.

   ----------------------------------------------------------------
   SECURITY WARNING — READ THIS BEFORE USING MEDIBOOK FOR REAL
   ----------------------------------------------------------------
   This is a SCHOOL DEMO ONLY. LocalStorage authentication is NOT
   secure and must never be used for a real healthcare website:
     - Passwords are stored in plain text in the browser. Anyone
       with access to the device (or to the browser's developer
       tools) can read them.
     - There is no server to check a password, no encryption, no
       password hashing, no account lockout and no audit trail.
     - Data lives in one browser only: it is not shared, not backed
       up, and can be changed or deleted by anyone using the device.
     - Real medical records need a secure server, encrypted storage,
       hashed passwords, proper access control and data-protection
       law compliance (for example NDPR in Nigeria / GDPR in Europe).
   Never put real patient information into this demo.
   ============================================================ */

(function () {
  "use strict";

  /* ---------------- Storage keys (one place, used everywhere) ---------------- */
  var KEYS = {
    users: "medibook_users",
    session: "medibook_session",
    doctors: "medibook_doctors",
    patients: "medibook_patients",
    appointments: "medibook_appointments",
    schedules: "medibook_schedules",
    settings: "medibook_settings"
  };

  var DEMO_PASSWORD = "Demo123!";
  var DEMO_DATE = "2026-11-27";

  /* ---------------- Demo accounts: 3 admin, 3 doctor, 3 patient ----------------
     Every user has: unique id, full name, email, password (demo login),
     role (admin / doctor / patient) and registration date. Doctor and
     patient accounts also link to their profile with profileId. */
  var DEMO_USERS = [
    { id: "admin-1", name: "Ngozi Eze", email: "admin1@medibook.test", password: DEMO_PASSWORD, role: "admin", registrationDate: DEMO_DATE },
    { id: "admin-2", name: "Olumide Ade", email: "admin2@medibook.test", password: DEMO_PASSWORD, role: "admin", registrationDate: DEMO_DATE },
    { id: "admin-3", name: "Chioma Okonkwo", email: "admin3@medibook.test", password: DEMO_PASSWORD, role: "admin", registrationDate: DEMO_DATE },
    { id: "doctor-1", name: "Dr. Adaeze Okafor", email: "doctor1@medibook.test", password: DEMO_PASSWORD, role: "doctor", profileId: 1, registrationDate: DEMO_DATE },
    { id: "doctor-2", name: "Dr. Chidi Eze", email: "doctor2@medibook.test", password: DEMO_PASSWORD, role: "doctor", profileId: 2, registrationDate: DEMO_DATE },
    { id: "doctor-3", name: "Dr. Fatima Bello", email: "doctor3@medibook.test", password: DEMO_PASSWORD, role: "doctor", profileId: 3, registrationDate: DEMO_DATE },
    { id: "patient-1", name: "Temitope Faith", email: "patient1@medibook.test", password: DEMO_PASSWORD, role: "patient", profileId: 1, registrationDate: DEMO_DATE },
    { id: "patient-2", name: "Amina Yusuf", email: "patient2@medibook.test", password: DEMO_PASSWORD, role: "patient", profileId: 2, registrationDate: DEMO_DATE },
    { id: "patient-3", name: "John Obi", email: "patient3@medibook.test", password: DEMO_PASSWORD, role: "patient", profileId: 3, registrationDate: DEMO_DATE }
  ];

  /* ---------------- Sample doctor profiles ---------------- */
  var SAMPLE_DOCTORS = [
    { id: 1, userId: "doctor-1", name: "Dr. Adaeze Okafor", specialty: "Cardiologist", experience: "12 years experience", location: "Lagos General Hospital", fee: "₦25,000", rating: "4.9", available: "Mon – Fri, 9:00 AM – 4:00 PM", email: "doctor1@medibook.test" },
    { id: 2, userId: "doctor-2", name: "Dr. Chidi Eze", specialty: "Paediatrician", experience: "9 years experience", location: "Lagos General Hospital", fee: "₦18,000", rating: "4.8", available: "Mon – Sat, 8:00 AM – 2:00 PM", email: "doctor2@medibook.test" },
    { id: 3, userId: "doctor-3", name: "Dr. Fatima Bello", specialty: "Dermatologist", experience: "10 years experience", location: "Ikeja Medical Centre", fee: "₦20,000", rating: "4.9", available: "Tue – Sat, 10:00 AM – 5:00 PM", email: "doctor3@medibook.test" },
    { id: 4, userId: null, name: "Dr. Emeka Nwosu", specialty: "General Physician", experience: "7 years experience", location: "Lekki Health Clinic", fee: "₦15,000", rating: "4.7", available: "Mon – Fri, 8:00 AM – 3:00 PM", email: "emeka.nwosu@medibook.test" },
    { id: 5, userId: null, name: "Dr. Grace Adeyemi", specialty: "Gynaecologist", experience: "11 years experience", location: "Ikeja Medical Centre", fee: "₦22,000", rating: "4.8", available: "Mon, Wed, Fri, 9:00 AM – 4:00 PM", email: "grace.adeyemi@medibook.test" },
    { id: 6, userId: null, name: "Dr. Tunde Balogun", specialty: "Orthopaedic Surgeon", experience: "14 years experience", location: "Lagos General Hospital", fee: "₦30,000", rating: "4.9", available: "Tue – Thu, 9:00 AM – 1:00 PM", email: "tunde.balogun@medibook.test" }
  ];

  /* ---------------- Sample patient profiles ---------------- */
  var SAMPLE_PATIENTS = [
    { id: 1, userId: "patient-1", name: "Temitope Faith", email: "patient1@medibook.test", phone: "+234 800 000 0001", lastVisit: "20 Nov 2026" },
    { id: 2, userId: "patient-2", name: "Amina Yusuf", email: "patient2@medibook.test", phone: "+234 800 000 0002", lastVisit: "18 Nov 2026" },
    { id: 3, userId: "patient-3", name: "John Obi", email: "patient3@medibook.test", phone: "+234 800 000 0003", lastVisit: "15 Nov 2026" },
    { id: 4, userId: null, name: "Sarah Ade", email: "sarah@example.com", phone: "+234 800 000 0004", lastVisit: "12 Nov 2026" }
  ];

  /* ---------------- Sample appointments ----------------
     status is always one of: Pending, Accepted, Completed, Cancelled. */
  var SAMPLE_APPOINTMENTS = [
    { id: 1, patientId: 1, doctorId: 1, patient: "Temitope Faith", patientEmail: "patient1@medibook.test", doctor: "Dr. Adaeze Okafor", date: "27 Nov 2026", time: "10:00 AM", reason: "Heart check-up and blood pressure review", status: "Accepted", createdAt: "2026-11-26" },
    { id: 2, patientId: 2, doctorId: 2, patient: "Amina Yusuf", patientEmail: "patient2@medibook.test", doctor: "Dr. Chidi Eze", date: "27 Nov 2026", time: "11:30 AM", reason: "Child health check-up", status: "Pending", createdAt: "2026-11-26" },
    { id: 3, patientId: 3, doctorId: 3, patient: "John Obi", patientEmail: "patient3@medibook.test", doctor: "Dr. Fatima Bello", date: "28 Nov 2026", time: "09:00 AM", reason: "Skin rash consultation", status: "Accepted", createdAt: "2026-11-26" },
    { id: 4, patientId: 4, doctorId: 4, patient: "Sarah Ade", patientEmail: "sarah@example.com", doctor: "Dr. Emeka Nwosu", date: "26 Nov 2026", time: "02:00 PM", reason: "General health check-up", status: "Completed", createdAt: "2026-11-25" },
    { id: 5, patientId: 1, doctorId: 5, patient: "Temitope Faith", patientEmail: "patient1@medibook.test", doctor: "Dr. Grace Adeyemi", date: "24 Nov 2026", time: "10:30 AM", reason: "Routine women's health check-up", status: "Completed", createdAt: "2026-11-23" }
  ];

  /* Default reason per doctor, used when older stored appointments
     have no reason yet. */
  var REASON_BY_DOCTOR = {
    1: "Heart check-up and blood pressure review",
    2: "Child health check-up",
    3: "Skin rash consultation",
    4: "General health check-up",
    5: "Routine women's health check-up",
    6: "Joint pain consultation"
  };

  /* ---------------- Sample doctor schedules ----------------
     One entry per working day: doctorId, day, start and end time. */
  function scheduleEntries(doctorId, days, startTime, endTime) {
    return days.map(function (day, index) {
      return { id: doctorId * 100 + index + 1, doctorId: doctorId, day: day, startTime: startTime, endTime: endTime, available: true };
    });
  }
  var SAMPLE_SCHEDULES = []
    .concat(scheduleEntries(1, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "09:00", "16:00"))
    .concat(scheduleEntries(2, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], "08:00", "14:00"))
    .concat(scheduleEntries(3, ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], "10:00", "17:00"))
    .concat(scheduleEntries(4, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "08:00", "15:00"))
    .concat(scheduleEntries(5, ["Monday", "Wednesday", "Friday"], "09:00", "16:00"))
    .concat(scheduleEntries(6, ["Tuesday", "Wednesday", "Thursday"], "09:00", "13:00"));

  /* ============================================================
     LOW-LEVEL HELPERS — load / save, safely
     ============================================================ */

  /* Read a key and parse its JSON. If the key is missing, empty or
     corrupted, return the fallback instead of throwing. If a
     collection key parses to something that is not an array, the
     fallback is used too — a damaged list is never treated as data. */
  function load(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (parsed === null || parsed === undefined) return fallback;
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
      return parsed;
    } catch (error) {
      return fallback;
    }
  }

  /* Save a value as JSON. Returns false (instead of throwing) if
     storage is blocked or full. */
  function save(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function remove(key) {
    try { window.localStorage.removeItem(key); } catch (error) {}
  }

  /* A unique id for new records: a prefix, the current time and a
     random part, so two records created in the same second differ. */
  function generateId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 10000);
  }

  /* ============================================================
     GENERIC CRUD — reusable for every collection
     ============================================================ */
  function getAll(key) { return load(key, []); }
  function saveAll(key, list) { return save(key, list); }

  function getById(key, id) {
    var list = getAll(key);
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(id)) return list[i];
    }
    return null;
  }

  /* Add an item, giving it an id first when it has none. */
  function addItem(key, item, prefix) {
    var list = getAll(key);
    if (item.id === undefined || item.id === null) {
      item.id = prefix ? generateId(prefix) : (list.length ? Math.max.apply(null, list.map(function (x) { return Number(x.id) || 0; })) + 1 : 1);
    }
    list.push(item);
    saveAll(key, list);
    return item;
  }

  /* Update one item by id. Returns the updated item, or null. */
  function updateItem(key, id, changes) {
    var list = getAll(key);
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(id)) {
        for (var field in changes) list[i][field] = changes[field];
        saveAll(key, list);
        return list[i];
      }
    }
    return null;
  }

  /* Delete one item by id. Returns true when something was removed. */
  function deleteItem(key, id) {
    var list = getAll(key);
    var kept = list.filter(function (item) { return String(item.id) !== String(id); });
    if (kept.length === list.length) return false;
    saveAll(key, kept);
    return true;
  }

  /* ============================================================
     SEEDING — run once per key, never overwrite, never duplicate
     ============================================================ */
  /* Seed a collection only when it has nothing usable stored yet:
     the key is missing, its JSON is corrupted, or it is not a list.
     Existing good data is never touched. */
  function seedCollectionIfEmpty(key, sample) {
    var raw = window.localStorage.getItem(key);
    if (raw === null) { save(key, sample); return; }
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) save(key, sample);
    } catch (error) {
      save(key, sample);
    }
  }

  /* Demo users: add each one ONLY when no user with that email
     exists yet. A user who registered with the same email keeps
     their own account and password — it is never overwritten. */
  function seedDemoUsers() {
    var users = getAll(KEYS.users);
    var changed = false;
    DEMO_USERS.forEach(function (demo) {
      var exists = users.some(function (u) { return u.email.toLowerCase() === demo.email.toLowerCase(); });
      if (!exists) { users.push(demo); changed = true; }
    });
    if (changed) saveAll(KEYS.users, users);
  }

  function seedAll() {
    seedDemoUsers();
    seedCollectionIfEmpty(KEYS.doctors, SAMPLE_DOCTORS);
    seedCollectionIfEmpty(KEYS.patients, SAMPLE_PATIENTS);
    seedCollectionIfEmpty(KEYS.appointments, SAMPLE_APPOINTMENTS);
    seedCollectionIfEmpty(KEYS.schedules, SAMPLE_SCHEDULES);
    migrateAppointments();
  }

  /* Fill in fields that older stored appointments do not have yet
     (reason and patient email), and rename the old "Confirmed"
     status to "Accepted". Existing values are never changed. */
  function migrateAppointments() {
    var appointments = getAll(KEYS.appointments);
    var patients = getAll(KEYS.patients);
    var changed = false;
    appointments.forEach(function (appt) {
      if (appt.status === "Confirmed") { appt.status = "Accepted"; changed = true; }
      if (!appt.reason) {
        appt.reason = REASON_BY_DOCTOR[appt.doctorId] || "General consultation";
        changed = true;
      }
      if (!appt.patientEmail) {
        var patient = null;
        for (var i = 0; i < patients.length; i++) {
          if (String(patients[i].id) === String(appt.patientId)) { patient = patients[i]; break; }
        }
        appt.patientEmail = patient ? patient.email : "";
        changed = true;
      }
    });
    if (changed) saveAll(KEYS.appointments, appointments);
  }

  seedAll();

  /* ============================================================
     USERS
     ============================================================ */
  function getUsers() { return getAll(KEYS.users); }
  function getUserById(id) { return getById(KEYS.users, id); }
  function getUserByEmail(email) {
    var wanted = (email || "").trim().toLowerCase();
    var found = getUsers().filter(function (u) { return (u.email || "").toLowerCase() === wanted; });
    return found.length ? found[0] : null;
  }
  function addUser(user) { return addItem(KEYS.users, user, "user"); }
  function updateUser(id, changes) { return updateItem(KEYS.users, id, changes); }
  function deleteUser(id) { return deleteItem(KEYS.users, id); }

  /* ============================================================
     DOCTOR + PATIENT PROFILES
     ============================================================ */
  function getDoctors() { return getAll(KEYS.doctors); }
  function getDoctorById(id) { return getById(KEYS.doctors, id); }
  function addDoctor(doctor) { return addItem(KEYS.doctors, doctor, "doctor"); }
  function updateDoctor(id, changes) { return updateItem(KEYS.doctors, id, changes); }
  function deleteDoctor(id) { return deleteItem(KEYS.doctors, id); }

  function getPatients() { return getAll(KEYS.patients); }
  function getPatientById(id) { return getById(KEYS.patients, id); }
  function addPatient(patient) { return addItem(KEYS.patients, patient, "patient"); }
  function updatePatient(id, changes) { return updateItem(KEYS.patients, id, changes); }
  function deletePatient(id) { return deleteItem(KEYS.patients, id); }

  /* ============================================================
     APPOINTMENTS + STATUS
     ============================================================ */
  var APPOINTMENT_STATUSES = ["Pending", "Accepted", "Rejected", "Completed", "Cancelled"];

  function getAppointments() { return getAll(KEYS.appointments); }
  function getAppointmentById(id) { return getById(KEYS.appointments, id); }
  function addAppointment(appointment) { return addItem(KEYS.appointments, appointment, "appt"); }
  function updateAppointment(id, changes) { return updateItem(KEYS.appointments, id, changes); }
  function deleteAppointment(id) { return deleteItem(KEYS.appointments, id); }

  /* Change only the status of an appointment. Returns the updated
     appointment, or null when the id or status is not valid. */
  function updateAppointmentStatus(id, status) {
    if (APPOINTMENT_STATUSES.indexOf(status) === -1) return null;
    return updateAppointment(id, { status: status });
  }

  function getAppointmentsForPatient(patientId) {
    return getAppointments().filter(function (a) { return String(a.patientId) === String(patientId); });
  }
  function getAppointmentsForDoctor(doctorId) {
    return getAppointments().filter(function (a) { return String(a.doctorId) === String(doctorId); });
  }

  /* ============================================================
     DOCTOR SCHEDULES
     ============================================================ */
  function getSchedules() { return getAll(KEYS.schedules); }
  function getScheduleForDoctor(doctorId) {
    return getSchedules().filter(function (s) { return String(s.doctorId) === String(doctorId); });
  }
  function addScheduleEntry(entry) { return addItem(KEYS.schedules, entry, "sched"); }
  function updateScheduleEntry(id, changes) { return updateItem(KEYS.schedules, id, changes); }
  function deleteScheduleEntry(id) { return deleteItem(KEYS.schedules, id); }

  /* ============================================================
     SESSION — who is logged in right now
     ============================================================ */
  function getSettings() { return load(KEYS.settings, { hospitalName: "Lagos General Hospital", adminEmail: "admin@medibook.example", bookingHours: "8:00 AM – 5:00 PM, Monday to Saturday" }); }
  function saveSettings(settings) { save(KEYS.settings, settings); }

  function getSession() { return load(KEYS.session, null); }
  function setSession(user) {
    if (!user) return false;
    return save(KEYS.session, { id: user.id, name: user.name, email: user.email, role: user.role, profileId: user.profileId || null });
  }
  function clearSession() { remove(KEYS.session); return true; }

  /* ============================================================
     RESET — for testing only
     Removes ALL MediBook data from this browser, then re-seeds
     the demo accounts, doctors, patients, appointments and
     schedules. Any account a user registered is deleted too.
     ============================================================ */
  function resetDemoData() {
    Object.keys(KEYS).forEach(function (name) { remove(KEYS[name]); });
    seedAll();
    return true;
  }

  /* ---------------- Public API ---------------- */
  window.MediBookStorage = {
    keys: KEYS,
    demoPassword: DEMO_PASSWORD,
    appointmentStatuses: APPOINTMENT_STATUSES,
    load: load,
    save: save,
    generateId: generateId,
    seedAll: seedAll,
    resetDemoData: resetDemoData,
    /* generic CRUD */
    getAll: getAll, saveAll: saveAll, getById: getById,
    addItem: addItem, updateItem: updateItem, deleteItem: deleteItem,
    /* users */
    getUsers: getUsers, getUserById: getUserById, getUserByEmail: getUserByEmail,
    addUser: addUser, updateUser: updateUser, deleteUser: deleteUser,
    /* profiles */
    getDoctors: getDoctors, getDoctorById: getDoctorById,
    addDoctor: addDoctor, updateDoctor: updateDoctor, deleteDoctor: deleteDoctor,
    getPatients: getPatients, getPatientById: getPatientById,
    addPatient: addPatient, updatePatient: updatePatient, deletePatient: deletePatient,
    /* appointments */
    getAppointments: getAppointments, getAppointmentById: getAppointmentById,
    addAppointment: addAppointment, updateAppointment: updateAppointment,
    deleteAppointment: deleteAppointment, updateAppointmentStatus: updateAppointmentStatus,
    getAppointmentsForPatient: getAppointmentsForPatient, getAppointmentsForDoctor: getAppointmentsForDoctor,
    /* schedules */
    getSchedules: getSchedules, getScheduleForDoctor: getScheduleForDoctor,
    addScheduleEntry: addScheduleEntry, updateScheduleEntry: updateScheduleEntry,
    deleteScheduleEntry: deleteScheduleEntry,
    /* session */
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    /* settings */
    getSettings: getSettings, saveSettings: saveSettings,
    /* demo accounts, without passwords, for the login page */
    demoAccounts: DEMO_USERS.map(function (u) { return { id: u.id, name: u.name, email: u.email, role: u.role }; })
  };

  /* Backwards-compatible read-only view for older page code. */
  window.MEDIBOOK_DATA = {
    doctors: getDoctors(),
    patients: getPatients(),
    appointments: getAppointments()
  };
})();
