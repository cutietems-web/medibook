/* ============================================================
   MediBook — js/appointments.js
   Appointment data helpers and the booking system
   (LocalStorage, via storage.js).

   Statuses: Pending, Accepted, Rejected, Completed, Cancelled.
   A new booking always starts as Pending; the doctor then
   accepts (Accepted) or rejects (Rejected) it.

   Booking rules (all checked in bookAppointment):
     - the doctor must be available on that weekday
     - the date must not be in the past
     - the time must be one of the doctor's free slots that day
     - a doctor cannot have two appointments in the same slot
     - no duplicate booking (same patient, doctor, date and time)
     - a patient cannot have two appointments at the same time
   ============================================================ */

(function () {
  "use strict";

  var SLOT_MINUTES = 30;
  var ACTIVE_STATUSES = ["Pending", "Accepted", "Completed"];
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function all() {
    return window.MediBookStorage ? window.MediBookStorage.getAppointments() : [];
  }

  function forPatient(patientName) {
    return all().filter(function (a) { return a.patient === patientName; });
  }

  function forDoctor(doctorName) {
    return all().filter(function (a) { return a.doctor === doctorName; });
  }

  function upcoming() {
    return all().filter(function (a) { return a.status === "Accepted" || a.status === "Pending"; });
  }

  function countByStatus(status) {
    return all().filter(function (a) { return a.status === status; }).length;
  }

  /* ---------- Dates and times ---------- */
  /* Dates are stored as "28 Nov 2026" (the format the site shows),
     but the booking form works with ISO dates ("2026-11-28"). */
  function parseDate(value) {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      var parts = value.split("-");
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }
    var parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  function formatDisplayDate(isoDate) {
    var date = parseDate(isoDate);
    if (!date) return isoDate;
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function todayISO() {
    var now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  }

  function isPastDate(isoDate) {
    return isoDate < todayISO();
  }

  function minutesToTime(minutes) {
    var hours24 = Math.floor(minutes / 60);
    var mins = minutes % 60;
    var period = hours24 >= 12 ? "PM" : "AM";
    var hours12 = hours24 % 12;
    if (hours12 === 0) hours12 = 12;
    return String(hours12).padStart(2, "0") + ":" + String(mins).padStart(2, "0") + " " + period;
  }

  function timeToMinutes(time) {
    var match = String(time || "").match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 0;
    var hours = Number(match[1]) % 12;
    if (match[3].toUpperCase() === "PM") hours += 12;
    return hours * 60 + Number(match[2]);
  }

  function weekdayName(isoDate) {
    var date = parseDate(isoDate);
    return date ? WEEKDAYS[date.getDay()] : "";
  }

  /* ---------- Availability ---------- */
  /* Is the doctor working on this date? (Source of truth: the
     doctor's schedule entries in LocalStorage.) */
  function isDoctorAvailable(doctorId, isoDate) {
    if (!window.MediBookStorage) return false;
    var day = weekdayName(isoDate);
    return window.MediBookStorage.getScheduleForDoctor(doctorId).some(function (s) { return s.day === day; });
  }

  /* Free 30-minute slots for a doctor on a date. Slots already
     booked (Pending / Accepted / Completed) are removed, and
     slots in the past are removed when the date is today. */
  function getAvailableSlots(doctorId, isoDate) {
    if (!window.MediBookStorage) return [];
    var day = weekdayName(isoDate);
    var schedules = window.MediBookStorage.getScheduleForDoctor(doctorId).filter(function (s) { return s.day === day; });
    if (!schedules.length) return [];
    var schedule = schedules[0];
    var startParts = schedule.startTime.split(":");
    var endParts = schedule.endTime.split(":");
    var start = Number(startParts[0]) * 60 + Number(startParts[1]);
    var end = Number(endParts[0]) * 60 + Number(endParts[1]);
    var displayDate = formatDisplayDate(isoDate);
    var taken = all()
      .filter(function (a) { return String(a.doctorId) === String(doctorId) && a.date === displayDate && ACTIVE_STATUSES.indexOf(a.status) !== -1; })
      .map(function (a) { return a.time; });
    var now = new Date();
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    var slots = [];
    for (var m = start; m + SLOT_MINUTES <= end; m += SLOT_MINUTES) {
      var label = minutesToTime(m);
      if (taken.indexOf(label) !== -1) continue;
      if (isoDate === todayISO() && m <= nowMinutes) continue;
      slots.push(label);
    }
    return slots;
  }

  /* ---------- Booking ---------- */
  /* Books an appointment. Returns { ok: true, appointment } or
     { ok: false, error }. The appointment gets a unique id and
     always carries the patient id and the doctor id. */
  function bookAppointment(patient, doctorId, isoDate, time, reason) {
    var storage = window.MediBookStorage;
    if (!storage) return { ok: false, error: "Storage is not available. Please try again." };
    if (!patient) return { ok: false, error: "Please log in as a patient to book an appointment." };
    var doctor = storage.getDoctorById(doctorId);
    if (!doctor) return { ok: false, error: "Please select a doctor." };
    if (!isoDate) return { ok: false, error: "Please select an appointment date." };
    if (isPastDate(isoDate)) return { ok: false, error: "You cannot book a date in the past. Please choose today or a future date." };
    if (!reason || !reason.trim()) return { ok: false, error: "Please tell the doctor the reason for your appointment." };
    if (!isDoctorAvailable(doctorId, isoDate)) {
      return { ok: false, error: doctor.name + " is not available on " + weekdayName(isoDate) + "s. Please choose another date." };
    }
    if (!time) return { ok: false, error: "Please select an available time slot." };
    var free = getAvailableSlots(doctorId, isoDate);
    if (free.indexOf(time) === -1) {
      return { ok: false, error: "That time slot is no longer available. Please choose another time." };
    }
    var displayDate = formatDisplayDate(isoDate);
    /* Duplicate booking: same patient, doctor, date and time. */
    var duplicate = all().some(function (a) {
      return String(a.patientId) === String(patient.id) && String(a.doctorId) === String(doctorId) &&
        a.date === displayDate && a.time === time && ACTIVE_STATUSES.indexOf(a.status) !== -1;
    });
    if (duplicate) return { ok: false, error: "You already have an appointment with " + doctor.name + " on " + displayDate + " at " + time + "." };
    /* Time clash: the patient already has an appointment then. */
    var clash = all().some(function (a) {
      return String(a.patientId) === String(patient.id) && a.date === displayDate && a.time === time &&
        ACTIVE_STATUSES.indexOf(a.status) !== -1;
    });
    if (clash) return { ok: false, error: "You already have an appointment on " + displayDate + " at " + time + ". Please choose another time." };
    var appointment = storage.addAppointment({
      patientId: patient.id,
      doctorId: doctor.id,
      patient: patient.name,
      patientEmail: patient.email,
      doctor: doctor.name,
      date: displayDate,
      time: time,
      reason: reason.trim(),
      status: "Pending",
      createdAt: todayISO()
    });
    return { ok: true, appointment: appointment };
  }

  /* Cancel one of the patient's own pending appointments. */
  function cancelAppointment(id, patientId) {
    var storage = window.MediBookStorage;
    if (!storage) return { ok: false, error: "Storage is not available." };
    var appt = storage.getAppointmentById(id);
    if (!appt) return { ok: false, error: "Appointment not found." };
    if (String(appt.patientId) !== String(patientId)) return { ok: false, error: "That appointment does not belong to you." };
    if (appt.status !== "Pending") return { ok: false, error: "Only pending appointments can be cancelled." };
    storage.updateAppointmentStatus(id, "Cancelled");
    return { ok: true };
  }

  window.MediBookAppointments = {
    all: all,
    forPatient: forPatient,
    forDoctor: forDoctor,
    upcoming: upcoming,
    countByStatus: countByStatus,
    parseDate: parseDate,
    formatDisplayDate: formatDisplayDate,
    todayISO: todayISO,
    isPastDate: isPastDate,
    isDoctorAvailable: isDoctorAvailable,
    getAvailableSlots: getAvailableSlots,
    bookAppointment: bookAppointment,
    cancelAppointment: cancelAppointment,
    /* Status changes go through storage.js, which validates the status. */
    updateStatus: function (id, status) {
      return window.MediBookStorage ? window.MediBookStorage.updateAppointmentStatus(id, status) : null;
    }
  };
})();
