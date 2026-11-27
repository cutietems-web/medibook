/* ============================================================
   MediBook — js/doctor.js
   Doctor dashboard logic.
   A doctor only ever sees their own profile and their own
   appointments (matched by doctor id). Accepting, rejecting or
   completing an appointment updates it in LocalStorage through
   storage.js, so the patient sees the new status when they open
   their own appointments — there is one shared copy of the data.
   ============================================================ */

(function () {
  "use strict";

  var storage = window.MediBookStorage;
  var WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  /* ---------- Dates ---------- */
  /* Appointments store dates as "27 Nov 2026" (or ISO "2026-11-27"
     for new ones). Both parse to a real date. */
  function parseDate(value) {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      var parts = value.split("-");
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }
    var parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  function formatDate(date) {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function isSameDay(a, b) {
    return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function timeToMinutes(time) {
    var match = String(time || "").match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 0;
    var hours = Number(match[1]) % 12;
    if (match[3].toUpperCase() === "PM") hours += 12;
    return hours * 60 + Number(match[2]);
  }

  /* ---------- Who is this doctor? ---------- */
  function getCurrentDoctor() {
    if (!storage || !window.MediBookAuth) return null;
    var user = window.MediBookAuth.getCurrentUser();
    if (!user || user.role !== "doctor") return null;
    if (user.profileId) {
      var byProfile = storage.getDoctorById(user.profileId);
      if (byProfile) return byProfile;
    }
    var byUser = storage.getDoctors().filter(function (d) { return d.userId === user.id; });
    return byUser.length ? byUser[0] : null;
  }

  function getDoctorById(id) {
    var doctors = storage ? storage.getDoctors() : [];
    return doctors.find(function (d) { return String(d.id) === String(id); }) || doctors[0] || null;
  }

  function getOwnAppointments(doctor) {
    if (!storage || !doctor) return [];
    return storage.getAppointmentsForDoctor(doctor.id).slice().sort(function (a, b) {
      var da = parseDate(a.date), db = parseDate(b.date);
      if (da && db && da.getTime() !== db.getTime()) return da - db;
      return timeToMinutes(a.time) - timeToMinutes(b.time);
    });
  }

  function getRequests(doctorName) {
    return window.MediBookAppointments
      ? window.MediBookAppointments.forDoctor(doctorName).filter(function (a) { return a.status === "Pending"; })
      : [];
  }

  function initials(name) {
    return (name || "")
      .replace("Dr. ", "")
      .split(" ")
      .map(function (part) { return part.charAt(0); })
      .slice(0, 2)
      .join("");
  }

  function statusBadge(status) {
    var cls = status === "Accepted" ? "badge-blue" : status === "Completed" ? "badge-green" : (status === "Cancelled" || status === "Rejected") ? "badge-red" : "badge-amber";
    return '<span class="badge ' + cls + '">' + status + "</span>";
  }

  function showNotice(message, isSuccess) {
    var notice = document.getElementById("page-notice");
    if (!notice) return;
    notice.textContent = message;
    notice.classList.add("show");
    if (isSuccess) notice.classList.add("success");
    else notice.classList.remove("success");
    notice.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- Dashboard rendering ---------- */
  function renderDashboard(doctor) {
    var today = new Date();
    var appointments = getOwnAppointments(doctor);
    var todays = appointments.filter(function (a) { return isSameDay(parseDate(a.date), today); });
    var pending = appointments.filter(function (a) { return a.status === "Pending"; });
    var completed = appointments.filter(function (a) { return a.status === "Completed"; });

    /* Welcome + profile */
    var welcome = document.getElementById("welcome-title");
    if (welcome) welcome.textContent = "Welcome back, " + doctor.name;
    var welcomeDate = document.getElementById("welcome-date");
    if (welcomeDate) welcomeDate.textContent = today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " · " + doctor.specialty + " · " + doctor.location;
    var setText = function (id, value) { var el = document.getElementById(id); if (el) el.textContent = value; };
    setText("profile-avatar", initials(doctor.name));
    setText("profile-name", doctor.name);
    setText("profile-specialty", doctor.specialty);
    setText("profile-meta", doctor.experience + " · " + doctor.location);
    setText("profile-fee", doctor.fee);
    setText("profile-rating", doctor.rating);
    setText("profile-available", doctor.available);
    setText("profile-email", doctor.email || "");

    /* Statistics — all counted from this doctor's own appointments */
    setText("stat-total", String(appointments.length));
    setText("stat-today", String(todays.length));
    setText("stat-pending", String(pending.length));
    setText("stat-completed", String(completed.length));

    renderWeekCalendar(doctor, appointments, today);
    renderAppointmentList(appointments);
    fillAvailabilityForm(doctor);
    fillProfileForm(doctor);
  }

  /* ---------- Calendar-style schedule: this week, Monday to Sunday ---------- */
  function renderWeekCalendar(doctor, appointments, today) {
    var box = document.getElementById("week-calendar");
    if (!box) return;
    var schedules = storage ? storage.getScheduleForDoctor(doctor.id) : [];
    var byDay = {};
    schedules.forEach(function (s) { byDay[s.day] = s; });
    /* Monday of this week */
    var monday = new Date(today);
    var offset = (today.getDay() + 6) % 7; // Monday = 0
    monday.setDate(today.getDate() - offset);
    var html = "";
    for (var i = 0; i < 7; i++) {
      var day = new Date(monday);
      day.setDate(monday.getDate() + i);
      var dayName = WEEKDAYS[i];
      var schedule = byDay[dayName];
      var dayAppts = appointments.filter(function (a) { return isSameDay(parseDate(a.date), day); });
      var isToday = isSameDay(day, today);
      html += '<div class="week-day' + (isToday ? " today" : "") + '">' +
        "<strong>" + dayName.slice(0, 3) + "</strong>" +
        "<span>" + day.getDate() + " " + day.toLocaleDateString("en-GB", { month: "short" }) + "</span>" +
        (schedule
          ? "<span>" + schedule.startTime + " – " + schedule.endTime + "</span>"
          : '<span class="meta">Off</span>') +
        (dayAppts.length
          ? dayAppts.map(function (a) { return '<span class="week-appt">' + a.time + " · " + a.patient + "</span>"; }).join("")
          : '<span class="meta">No appointments</span>') +
        "</div>";
    }
    box.innerHTML = html;
  }

  /* ---------- Appointment list ---------- */
  function renderAppointmentList(appointments) {
    var list = document.getElementById("appointment-list");
    if (!list) return;
    if (!appointments.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-state__icon">📅</div><div class="empty-state__title">No appointments yet</div><p>When a patient books with you, it will appear here.</p></div>';
      return;
    }
    list.innerHTML = appointments.map(function (appt) {
      var actions = "";
      if (appt.status === "Pending") {
        actions += '<button class="btn btn-green btn-sm" type="button" data-action="accept" data-id="' + appt.id + '">Accept</button> ';
        actions += '<button class="btn btn-outline btn-sm" type="button" data-action="reject" data-id="' + appt.id + '">Reject</button> ';
      } else if (appt.status === "Accepted") {
        actions += '<button class="btn btn-green btn-sm" type="button" data-action="complete" data-id="' + appt.id + '">Mark as Completed</button> ';
      }
      actions += '<button class="btn btn-outline btn-sm" type="button" data-action="details" data-id="' + appt.id + '">View Details</button>';
      return '<article class="card appt-card">' +
        '<div><h3 style="margin: 0;">' + appt.patient + "</h3>" +
        '<p class="meta" style="margin: 4px 0;">' + (appt.patientEmail || "") + "</p>" +
        "<p><strong>" + appt.date + " · " + appt.time + "</strong></p>" +
        "<p>Reason: " + (appt.reason || "General consultation") + "</p>" +
        "<p>" + statusBadge(appt.status) + "</p></div>" +
        '<div class="appt-actions">' + actions + "</div>" +
        "</article>";
    }).join("");
  }

  function showAppointmentDetails(id) {
    var doctor = getCurrentDoctor();
    var appt = storage ? storage.getAppointmentById(id) : null;
    var box = document.getElementById("appointment-details");
    if (!appt || !box) return;
    if (doctor && String(appt.doctorId) !== String(doctor.id)) return; // never show another doctor's appointment
    var patient = storage.getPatientById(appt.patientId);
    box.innerHTML =
      "<h3>Appointment details</h3>" +
      "<p><strong>Patient:</strong> " + appt.patient + "</p>" +
      "<p><strong>Patient email:</strong> " + (appt.patientEmail || "—") + "</p>" +
      "<p><strong>Patient phone:</strong> " + (patient && patient.phone ? patient.phone : "—") + "</p>" +
      "<p><strong>Doctor:</strong> " + appt.doctor + "</p>" +
      "<p><strong>Date:</strong> " + appt.date + "</p>" +
      "<p><strong>Time:</strong> " + appt.time + "</p>" +
      "<p><strong>Reason:</strong> " + (appt.reason || "General consultation") + "</p>" +
      "<p><strong>Status:</strong> " + appt.status + "</p>";
    box.classList.remove("hidden");
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- Appointment actions (all saved to LocalStorage) ---------- */
  function changeStatus(id, status, message) {
    var doctor = getCurrentDoctor();
    var appt = storage ? storage.getAppointmentById(id) : null;
    if (!appt || (doctor && String(appt.doctorId) !== String(doctor.id))) {
      showNotice("That appointment does not belong to you.");
      return;
    }
    var updated = storage.updateAppointmentStatus(id, status);
    if (updated) {
      showNotice(message + " — " + appt.patient + " will see the new status in their appointments.", true);
      renderDashboard(doctor);
    }
  }

  /* ---------- Availability form ---------- */
  function fillAvailabilityForm(doctor) {
    var form = document.getElementById("availability-form");
    if (!form || !storage) return;
    var schedules = storage.getScheduleForDoctor(doctor.id);
    var byDay = {};
    schedules.forEach(function (s) { byDay[s.day] = s; });
    WEEKDAYS.slice(0, 6).forEach(function (day) {
      var checkbox = form.querySelector('input[name="day"][value="' + day + '"]');
      if (checkbox) checkbox.checked = !!byDay[day];
    });
    var first = schedules[0];
    var start = document.getElementById("avail-start");
    var end = document.getElementById("avail-end");
    if (start && first) start.value = first.startTime;
    if (end && first) end.value = first.endTime;
  }

  function saveAvailability(event) {
    event.preventDefault();
    var doctor = getCurrentDoctor();
    var form = document.getElementById("availability-form");
    if (!doctor || !form || !storage) return;
    var start = document.getElementById("avail-start").value;
    var end = document.getElementById("avail-end").value;
    if (!start || !end) { showNotice("Please choose a start and end time."); return; }
    if (start >= end) { showNotice("The end time must be after the start time."); return; }
    var days = Array.prototype.slice.call(form.querySelectorAll('input[name="day"]:checked')).map(function (c) { return c.value; });
    if (!days.length) { showNotice("Please choose at least one working day."); return; }
    /* Replace this doctor's schedule with the new one. */
    storage.getScheduleForDoctor(doctor.id).forEach(function (s) { storage.deleteScheduleEntry(s.id); });
    days.forEach(function (day) {
      storage.addScheduleEntry({ doctorId: doctor.id, day: day, startTime: start, endTime: end, available: true });
    });
    var summary = days.join(", ") + ", " + start + " – " + end;
    storage.updateDoctor(doctor.id, { available: summary });
    showNotice("Availability saved — you are now available " + summary + ".", true);
    renderDashboard(getCurrentDoctor());
  }

  /* ---------- Profile + fee form ---------- */
  function fillProfileForm(doctor) {
    var form = document.getElementById("profile-form");
    if (!form) return;
    var setValue = function (id, value) { var el = document.getElementById(id); if (el) el.value = value; };
    setValue("profile-name-input", doctor.name.replace(/^Dr\. /, ""));
    setValue("profile-specialty-input", doctor.specialty);
    setValue("profile-location-input", doctor.location);
    setValue("profile-experience-input", doctor.experience);
    setValue("profile-fee-input", (doctor.fee || "").replace(/[₦,]/g, "").trim());
    setValue("profile-email-input", doctor.email || "");
  }

  function formatFee(raw) {
    var digits = String(raw || "").replace(/[^0-9]/g, "");
    if (!digits) return "";
    return "₦" + Number(digits).toLocaleString("en-NG");
  }

  function saveProfile(event) {
    event.preventDefault();
    var doctor = getCurrentDoctor();
    if (!doctor || !storage) return;
    var getValue = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; };
    var name = getValue("profile-name-input");
    var specialty = getValue("profile-specialty-input");
    var location = getValue("profile-location-input");
    var experience = getValue("profile-experience-input");
    var fee = formatFee(getValue("profile-fee-input"));
    var email = getValue("profile-email-input");
    if (!name || !specialty) { showNotice("Please enter your name and specialty."); return; }
    if (!fee) { showNotice("Please enter a consultation fee."); return; }
    var fullName = name.indexOf("Dr.") === 0 ? name : "Dr. " + name;
    storage.updateDoctor(doctor.id, { name: fullName, specialty: specialty, location: location, experience: experience, fee: fee, email: email });
    if (window.MediBookAuth) {
      var user = window.MediBookAuth.getCurrentUser();
      if (user) storage.updateUser(user.id, { name: fullName, email: email });
    }
    showNotice("Profile saved — your consultation fee is now " + fee + ".", true);
    renderDashboard(getCurrentDoctor());
  }

  /* ---------- Doctor settings page (doctor-settings.html) ---------- */
  function initSettings(doctor) {
    var nameInput = document.getElementById("doctor-name");
    if (!nameInput) return;
    nameInput.value = doctor.name;
    var setValue = function (id, value) { var el = document.getElementById(id); if (el) el.value = value; };
    setValue("specialty", doctor.specialty);
    setValue("fee", doctor.fee);
    setValue("hours", doctor.available);
    var saveButton = document.getElementById("settings-save");
    if (saveButton) {
      saveButton.addEventListener("click", function () {
        var name = nameInput.value.trim();
        var specialty = document.getElementById("specialty").value.trim();
        var fee = formatFee(document.getElementById("fee").value);
        var hours = document.getElementById("hours").value.trim();
        if (!name || !specialty || !fee) { showNotice("Please enter your name, specialty and consultation fee."); return; }
        storage.updateDoctor(doctor.id, { name: name, specialty: specialty, fee: fee, available: hours });
        showNotice("Settings saved — your consultation fee is now " + fee + ".", true);
      });
    }
  }

  /* ---------- Start ---------- */
  function init() {
    var dashboard = document.getElementById("doctor-dashboard");
    var settings = document.getElementById("doctor-name");
    if (!dashboard && !settings) return;
    var doctor = getCurrentDoctor();
    if (!doctor) {
      var box = document.getElementById("appointment-list");
      if (box) box.innerHTML = "<p>Please log in with a doctor account to see your dashboard.</p>";
      return;
    }
    if (dashboard) {
      renderDashboard(doctor);
      var list = document.getElementById("appointment-list");
      if (list) {
        list.addEventListener("click", function (event) {
          var button = event.target.closest("[data-action]");
          if (!button) return;
          var id = button.getAttribute("data-id");
          var action = button.getAttribute("data-action");
          if (action === "accept") changeStatus(id, "Accepted", "Appointment accepted");
          else if (action === "reject") {
            if (window.confirm("Reject this appointment? The patient will see it as Rejected.")) {
              changeStatus(id, "Rejected", "Appointment rejected");
            }
          } else if (action === "complete") changeStatus(id, "Completed", "Appointment marked as completed");
          else if (action === "details") showAppointmentDetails(id);
        });
      }
      var availForm = document.getElementById("availability-form");
      if (availForm) availForm.addEventListener("submit", saveAvailability);
      var profileForm = document.getElementById("profile-form");
      if (profileForm) profileForm.addEventListener("submit", saveProfile);
    }
    if (settings) initSettings(doctor);
  }

  window.MediBookDoctor = {
    getDoctorById: getDoctorById,
    getCurrentDoctor: getCurrentDoctor,
    getOwnAppointments: getOwnAppointments,
    getRequests: getRequests,
    parseDate: parseDate,
    formatDate: formatDate,
    init: init
  };

  init();
})();
