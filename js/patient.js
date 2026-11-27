/* ============================================================
   MediBook — js/patient.js
   Patient dashboard helpers and the booking form.
   Search doctors by name or specialty, view doctor profiles
   and fees, book an appointment, and manage your appointments —
   always read live from LocalStorage, so a status change made
   by a doctor shows up here straight away.
   Booking rules live in js/appointments.js (bookAppointment).
   ============================================================ */

(function () {
  "use strict";

  function getCurrentPatient() {
    if (!window.MediBookStorage || !window.MediBookAuth) return null;
    var user = window.MediBookAuth.getCurrentUser();
    if (!user || user.role !== "patient") return null;
    if (user.profileId) {
      var byProfile = window.MediBookStorage.getPatientById(user.profileId);
      if (byProfile) return byProfile;
    }
    var byUser = window.MediBookStorage.getPatients().filter(function (p) { return p.userId === user.id; });
    return byUser.length ? byUser[0] : null;
  }

  function searchDoctors(query, specialty) {
    var doctors = window.MediBookStorage ? window.MediBookStorage.getDoctors() : [];
    var q = (query || "").trim().toLowerCase();
    return doctors.filter(function (d) {
      var matchesQuery = !q || d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q);
      var matchesSpecialty = !specialty || d.specialty === specialty;
      return matchesQuery && matchesSpecialty;
    });
  }

  function getSpecialties() {
    var doctors = window.MediBookStorage ? window.MediBookStorage.getDoctors() : [];
    var seen = {};
    var list = [];
    doctors.forEach(function (d) {
      if (!seen[d.specialty]) { seen[d.specialty] = true; list.push(d.specialty); }
    });
    return list;
  }

  function statusBadge(status) {
    var cls = status === "Accepted" ? "badge-blue" : status === "Completed" ? "badge-green" : (status === "Cancelled" || status === "Rejected") ? "badge-red" : "badge-amber";
    return '<span class="badge ' + cls + '">' + status + "</span>";
  }

  function showNotice(noticeId, message, isSuccess) {
    var notice = document.getElementById(noticeId);
    if (!notice) return;
    notice.textContent = message;
    notice.classList.add("show");
    if (isSuccess) notice.classList.add("success");
    else notice.classList.remove("success");
  }

  /* ---------- Patient appointments (live from LocalStorage) ---------- */
  /* Fill a <tbody> with this patient's appointments. Pass true for
     the history table to show only finished appointments. */
  function renderAppointments(tbodyId, historyOnly) {
    var tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    var patient = getCurrentPatient();
    var all = window.MediBookStorage ? window.MediBookStorage.getAppointments() : [];
    var mine = patient
      ? all.filter(function (a) { return String(a.patientId) === String(patient.id); })
      : [];
    var shown = historyOnly
      ? mine.filter(function (a) { return a.status === "Completed" || a.status === "Cancelled" || a.status === "Rejected"; })
      : mine.filter(function (a) { return a.status === "Pending" || a.status === "Accepted"; });
    if (!shown.length) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-state__icon">📅</div>' +
        '<div class="empty-state__title">No appointments here yet</div>' +
        "<p>When you book an appointment it will appear here.</p></div></td></tr>";
      return;
    }
    tbody.innerHTML = shown.map(function (a) {
      if (historyOnly) {
        return "<tr><td>" + a.doctor + "</td><td>" + a.date + "</td><td>" + (a.reason || "—") + "</td><td>" + statusBadge(a.status) + "</td></tr>";
      }
      var cancel = a.status === "Pending"
        ? '<button class="btn btn-outline btn-sm" type="button" data-cancel="' + a.id + '">Cancel</button>'
        : "";
      return "<tr><td>" + a.doctor + "</td><td>" + a.date + "</td><td>" + a.time + "</td><td>" + statusBadge(a.status) + "</td><td>" + cancel + "</td></tr>";
    }).join("");
  }

  function renderAllAppointments() {
    renderAppointments("patient-appointments-body", false);
    renderAppointments("my-appointments-body", false);
    renderAppointments("history-body", true);
  }

  /* Cancel a pending appointment (only your own, only Pending). */
  function cancelMyAppointment(id) {
    var patient = getCurrentPatient();
    if (!patient) return;
    var result = window.MediBookAppointments.cancelAppointment(id, patient.id);
    if (result.ok) {
      showNotice("page-notice", "Appointment cancelled.", true);
      renderAllAppointments();
      fillDashboard();
    } else {
      showNotice("page-notice", result.error);
    }
  }

  /* ---------- Patient dashboard (welcome, counts, profile) ---------- */
  function fillDashboard() {
    var patient = getCurrentPatient();
    if (!patient) return;
    var setText = function (id, value) { var el = document.getElementById(id); if (el) el.textContent = value; };
    setText("patient-welcome", "Welcome back, " + patient.name.split(" ")[0]);
    setText("patient-name", patient.name);
    setText("patient-email", patient.email);
    setText("patient-phone", patient.phone || "—");
    var all = window.MediBookStorage ? window.MediBookStorage.getAppointments() : [];
    var mine = all.filter(function (a) { return String(a.patientId) === String(patient.id); });
    setText("count-upcoming", String(mine.filter(function (a) { return a.status === "Pending" || a.status === "Accepted"; }).length));
    setText("count-past", String(mine.filter(function (a) { return a.status === "Completed" || a.status === "Cancelled" || a.status === "Rejected"; }).length));
    setText("count-doctors", String(window.MediBookStorage.getDoctors().length));
  }

  /* ---------- Browse: search by name, filter by specialty ---------- */
  function initBrowseSearch() {
    var input = document.getElementById("browse-search");
    var select = document.getElementById("browse-specialty");
    if (!input && !select) return;
    if (select) {
      getSpecialties().forEach(function (specialty) {
        var option = document.createElement("option");
        option.value = specialty;
        option.textContent = specialty;
        select.appendChild(option);
      });
    }
    var run = function () {
      var results = searchDoctors(input ? input.value : "", select ? select.value : "");
      var container = document.getElementById("browse-doctors");
      if (!container || !window.MediBookStorage) return;
      /* Reuse the shared doctor-card rendering from main.js by
         re-rendering through the same markup it uses. */
      if (window.MediBookPatient && window.MediBookPatient.renderDoctorCards) {
        window.MediBookPatient.renderDoctorCards(container, results);
      }
    };
    if (input) input.addEventListener("input", run);
    if (select) select.addEventListener("change", run);
    var form = document.getElementById("browse-search-form");
    if (form) form.addEventListener("submit", function (event) { event.preventDefault(); run(); });
  }

  /* ---------- Booking form ---------- */
  function fillDoctorSelect(selectedId) {
    var select = document.getElementById("book-doctor");
    if (!select || !window.MediBookStorage) return;
    var doctors = window.MediBookStorage.getDoctors();
    select.innerHTML = '<option value="">Choose a doctor</option>' + doctors.map(function (d) {
      return '<option value="' + d.id + '"' + (String(d.id) === String(selectedId) ? " selected" : "") + ">" +
        d.name + " — " + d.specialty + " — " + d.fee + "</option>";
    }).join("");
    updateDoctorInfo();
  }

  function updateDoctorInfo() {
    var select = document.getElementById("book-doctor");
    var info = document.getElementById("book-doctor-info");
    if (!select || !info || !window.MediBookStorage) return;
    var doctor = select.value ? window.MediBookStorage.getDoctorById(select.value) : null;
    if (!doctor) { info.textContent = ""; return; }
    var days = window.MediBookStorage.getScheduleForDoctor(doctor.id).map(function (s) { return s.day.slice(0, 3); }).join(", ");
    info.textContent = "Consultation fee: " + doctor.fee + " · Available: " + (days || "no working days set") + " · " + doctor.location;
  }

  function refreshSlots() {
    var doctorSelect = document.getElementById("book-doctor");
    var dateInput = document.getElementById("book-date");
    var timeSelect = document.getElementById("book-time");
    if (!doctorSelect || !dateInput || !timeSelect) return;
    var doctorId = doctorSelect.value;
    var date = dateInput.value;
    if (!doctorId || !date) {
      timeSelect.innerHTML = '<option value="">Choose a doctor and date first</option>';
      return;
    }
    var slots = window.MediBookAppointments.getAvailableSlots(doctorId, date);
    if (!window.MediBookAppointments.isDoctorAvailable(doctorId, date)) {
      var weekday = new Date(date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long" });
      timeSelect.innerHTML = '<option value="">Doctor is not available on ' + weekday + "s</option>";
      return;
    }
    if (!slots.length) {
      timeSelect.innerHTML = '<option value="">No free slots on this date</option>';
      return;
    }
    timeSelect.innerHTML = '<option value="">Choose a time</option>' + slots.map(function (s) {
      return '<option value="' + s + '">' + s + "</option>";
    }).join("");
  }

  function initBooking() {
    var form = document.getElementById("booking-form");
    if (!form) return;
    var dateInput = document.getElementById("book-date");
    if (dateInput) dateInput.min = window.MediBookAppointments.todayISO();
    var params = new URLSearchParams(window.location.search);
    fillDoctorSelect(params.get("doctor"));
    var doctorSelect = document.getElementById("book-doctor");
    if (doctorSelect) doctorSelect.addEventListener("change", function () { updateDoctorInfo(); refreshSlots(); });
    if (dateInput) dateInput.addEventListener("change", refreshSlots);
    refreshSlots();
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var patient = getCurrentPatient();
      var doctorId = doctorSelect.value;
      var date = dateInput.value;
      var time = document.getElementById("book-time").value;
      var reason = document.getElementById("book-reason").value;
      var result = window.MediBookAppointments.bookAppointment(patient, doctorId, date, time, reason);
      var confirmation = document.getElementById("booking-confirmation");
      if (!result.ok) {
        showNotice("booking-notice", result.error);
        if (confirmation) confirmation.classList.add("hidden");
        return;
      }
      var appt = result.appointment;
      showNotice("booking-notice", "Appointment booked! " + appt.doctor + " will review your request.", true);
      if (confirmation) {
        confirmation.innerHTML =
          "<h3>Booking confirmed</h3>" +
          "<p><strong>Doctor:</strong> " + appt.doctor + "</p>" +
          "<p><strong>Date:</strong> " + appt.date + "</p>" +
          "<p><strong>Time:</strong> " + appt.time + "</p>" +
          "<p><strong>Reason:</strong> " + appt.reason + "</p>" +
          "<p><strong>Status:</strong> Pending — the doctor will accept or reject it.</p>" +
          '<p><a class="btn btn-primary btn-sm" href="patient-appointments.html">View My Appointments</a></p>';
        confirmation.classList.remove("hidden");
      }
      document.getElementById("book-reason").value = "";
      refreshSlots();
      renderAllAppointments();
    });
  }

  /* "Book Appointment" on a doctor card: open the booking form
     with that doctor selected (or go to the browse page). */
  function initBookButtons() {
    document.addEventListener("click", function (event) {
      var button = event.target.closest("[data-book-doctor]");
      if (button) {
        var form = document.getElementById("booking-form");
        if (form) {
          event.preventDefault();
          fillDoctorSelect(button.getAttribute("data-book-doctor"));
          refreshSlots();
          form.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.location.href = "patient-browse.html?doctor=" + button.getAttribute("data-book-doctor");
        }
        return;
      }
      var cancelButton = event.target.closest("[data-cancel]");
      if (cancelButton) {
        event.preventDefault();
        if (window.confirm("Cancel this appointment?")) {
          cancelMyAppointment(cancelButton.getAttribute("data-cancel"));
        }
      }
    });
  }

  /* ---------- Patient settings: edit your own profile ---------- */
  function initPatientSettings() {
    var saveButton = document.getElementById("patient-settings-save");
    if (!saveButton) return;
    var patient = getCurrentPatient();
    if (!patient) return;
    var setValue = function (id, value) { var el = document.getElementById(id); if (el) el.value = value || ""; };
    setValue("patient-name", patient.name);
    setValue("patient-email", patient.email);
    setValue("patient-phone", patient.phone);
    saveButton.addEventListener("click", function () {
      var nameEl = document.getElementById("patient-name");
      var emailEl = document.getElementById("patient-email");
      var phoneEl = document.getElementById("patient-phone");
      var name = nameEl ? nameEl.value.trim() : "";
      var email = emailEl ? emailEl.value.trim() : "";
      if (!name || !email) { showNotice("page-notice", "Please enter your full name and email."); return; }
      window.MediBookStorage.updatePatient(patient.id, { name: name, email: email, phone: phoneEl ? phoneEl.value.trim() : "" });
      if (patient.userId) window.MediBookStorage.updateUser(patient.userId, { name: name, email: email });
      showNotice("page-notice", "Your profile has been updated.", true);
      fillDashboard();
    });
  }

  function init() {
    fillDashboard();
    renderAllAppointments();
    initBrowseSearch();
    initBooking();
    initBookButtons();
    initPatientSettings();
  }

  window.MediBookPatient = {
    searchDoctors: searchDoctors,
    getSpecialties: getSpecialties,
    getCurrentPatient: getCurrentPatient,
    renderAppointments: renderAppointments,
    renderAllAppointments: renderAllAppointments,
    cancelMyAppointment: cancelMyAppointment,
    fillDashboard: fillDashboard,
    init: init
  };

  init();
})();
