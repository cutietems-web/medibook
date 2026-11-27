/* ============================================================
   MediBook — js/admin.js
   Admin dashboard logic.
   Statistics, users, doctors and appointments are all read live
   from LocalStorage (storage.js) and every change is saved back
   there straight away.

   Safety: nothing is deleted without a confirmation dialog.
   Removing a doctor deletes their profile, their login account
   and their schedule, and cancels (does not delete) their
   upcoming appointments, so the history is kept.
   ============================================================ */

(function () {
  "use strict";

  var storage = window.MediBookStorage;

  function getCounts() {
    var doctors = storage ? storage.getDoctors() : [];
    var patients = storage ? storage.getPatients() : [];
    var users = storage ? storage.getUsers() : [];
    var appointments = window.MediBookAppointments ? window.MediBookAppointments.all() : [];
    return {
      users: users.length,
      doctors: doctors.length,
      patients: patients.length,
      appointments: appointments.length,
      pending: appointments.filter(function (a) { return a.status === "Pending"; }).length,
      completed: appointments.filter(function (a) { return a.status === "Completed"; }).length,
      accepted: appointments.filter(function (a) { return a.status === "Accepted"; }).length
    };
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
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ---------- Statistics ---------- */
  function renderStats() {
    var counts = getCounts();
    setText("stat-users", String(counts.users));
    setText("stat-doctors", String(counts.doctors));
    setText("stat-patients", String(counts.patients));
    setText("stat-appointments", String(counts.appointments));
    setText("stat-pending", String(counts.pending));
    setText("stat-completed", String(counts.completed));
  }

  /* ---------- Users: view all, search by name or email ---------- */
  function renderUsers() {
    var tbody = document.getElementById("users-body");
    if (!tbody || !storage) return;
    var query = "";
    var search = document.getElementById("user-search");
    if (search) query = search.value.trim().toLowerCase();
    var role = "";
    var roleFilter = document.getElementById("user-role-filter");
    if (roleFilter) role = roleFilter.value;
    var users = storage.getUsers().filter(function (u) {
      var matchesQuery = !query || u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query);
      var matchesRole = !role || u.role === role;
      return matchesQuery && matchesRole;
    });
    if (!users.length) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-state__icon">🔍</div><div class="empty-state__title">No users found</div><p>Try a different name, email or role.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = users.map(function (u) {
      return "<tr><td>" + u.name + "</td><td>" + u.email + "</td><td>" +
        u.role.charAt(0).toUpperCase() + u.role.slice(1) + "</td><td>" + u.registrationDate + "</td><td>" +
        (u.role === "admin" ? "—" : '<a class="btn btn-outline btn-sm" href="' + (u.role === "doctor" ? "admin-doctors.html" : "admin-patients.html") + '">View</a>') +
        "</td></tr>";
    }).join("");
  }

  /* ---------- Patients ---------- */
  function renderPatients() {
    var tbody = document.getElementById("patients-body");
    if (!tbody || !storage) return;
    var query = "";
    var search = document.getElementById("patient-search");
    if (search) query = search.value.trim().toLowerCase();
    var patients = storage.getPatients().filter(function (p) {
      return !query || p.name.toLowerCase().includes(query) || p.email.toLowerCase().includes(query);
    });
    if (!patients.length) {
      tbody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><div class="empty-state__icon">🔍</div><div class="empty-state__title">No patients found</div><p>Try a different name or email.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = patients.map(function (p) {
      var count = storage.getAppointments().filter(function (a) { return String(a.patientId) === String(p.id); }).length;
      return "<tr><td>" + p.name + "</td><td>" + p.email + "</td><td>" + (p.phone || "—") + "</td><td>" + count + " appointment" + (count === 1 ? "" : "s") + "</td></tr>";
    }).join("");
  }

  /* ---------- Doctors: view, add, edit, remove ---------- */
  function renderDoctors() {
    var tbody = document.getElementById("doctors-body");
    if (!tbody || !storage) return;
    var doctors = storage.getDoctors();
    if (!doctors.length) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="empty-state__icon">🩺</div><div class="empty-state__title">No doctors registered yet</div><p>Add a doctor using the form below.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = doctors.map(function (d) {
      return "<tr><td>" + d.name + "</td><td>" + d.specialty + "</td><td>" + d.location + "</td><td>" + d.fee + "</td>" +
        '<td><span class="badge badge-green">Active</span></td><td>' +
        '<a class="btn btn-outline btn-sm" href="doctor-profile.html?id=' + d.id + '">View</a> ' +
        '<button class="btn btn-outline btn-sm" type="button" data-edit-doctor="' + d.id + '">Edit</button> ' +
        '<button class="btn btn-outline btn-sm" type="button" data-remove-doctor="' + d.id + '">Remove</button>' +
        "</td></tr>";
    }).join("");
  }

  function formatFee(raw) {
    var digits = String(raw || "").replace(/[^0-9]/g, "");
    if (!digits) return "";
    return "₦" + Number(digits).toLocaleString("en-NG");
  }

  function getField(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function saveDoctor(event) {
    event.preventDefault();
    var form = document.getElementById("doctor-form");
    if (!form || !storage) return;
    var id = getField("doctor-id-input");
    var name = getField("doctor-name-input");
    var specialty = getField("doctor-specialty-input");
    var location = getField("doctor-location-input");
    var fee = formatFee(getField("doctor-fee-input"));
    var experience = getField("doctor-experience-input");
    var email = getField("doctor-email-input");
    if (!name || !specialty || !email) { showNotice("Please enter the doctor's name, specialty and email."); return; }
    if (!fee) { showNotice("Please enter a consultation fee."); return; }
    var fullName = name.indexOf("Dr.") === 0 ? name : "Dr. " + name;
    if (id) {
      /* Edit an existing doctor. */
      storage.updateDoctor(id, { name: fullName, specialty: specialty, location: location, fee: fee, experience: experience, email: email });
      showNotice(fullName + " has been updated.", true);
    } else {
      /* Add a new doctor — with a login account so they can sign in. */
      if (storage.getUserByEmail(email)) {
        showNotice("An account with that email already exists. Please use a different email.");
        return;
      }
      var doctor = storage.addDoctor({ userId: null, name: fullName, specialty: specialty, experience: experience || "New doctor", location: location || "Lagos General Hospital", fee: fee, rating: "New", available: "Monday – Friday, 09:00 – 16:00", email: email });
      var user = storage.addUser({ name: fullName, email: email, password: storage.demoPassword, role: "doctor", profileId: doctor.id, registrationDate: new Date().toISOString().slice(0, 10) });
      storage.updateDoctor(doctor.id, { userId: user.id });
      /* A default working week, so the new doctor can be booked. */
      ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].forEach(function (day) {
        storage.addScheduleEntry({ doctorId: doctor.id, day: day, startTime: "09:00", endTime: "16:00", available: true });
      });
      showNotice(fullName + " has been added. They can log in with " + email + " and the demo password " + storage.demoPassword + ".", true);
    }
    resetDoctorForm();
    renderDoctors();
    renderStats();
    renderUsers();
  }

  function startEditDoctor(id) {
    var doctor = storage ? storage.getDoctorById(id) : null;
    if (!doctor) return;
    var setValue = function (fieldId, value) { var el = document.getElementById(fieldId); if (el) el.value = value; };
    setValue("doctor-id-input", String(doctor.id));
    setValue("doctor-name-input", doctor.name.replace(/^Dr\. /, ""));
    setValue("doctor-specialty-input", doctor.specialty);
    setValue("doctor-location-input", doctor.location);
    setValue("doctor-fee-input", (doctor.fee || "").replace(/[^0-9]/g, ""));
    setValue("doctor-experience-input", doctor.experience);
    setValue("doctor-email-input", doctor.email || "");
    setText("doctor-form-title", "Edit Doctor — " + doctor.name);
    var cancel = document.getElementById("doctor-form-cancel");
    if (cancel) cancel.classList.remove("hidden");
    var form = document.getElementById("doctor-form");
    if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetDoctorForm() {
    var form = document.getElementById("doctor-form");
    if (form) form.reset();
    setText("doctor-form-title", "Add a New Doctor");
    var cancel = document.getElementById("doctor-form-cancel");
    if (cancel) cancel.classList.add("hidden");
  }

  function removeDoctor(id) {
    var doctor = storage ? storage.getDoctorById(id) : null;
    if (!doctor) return;
    var upcoming = storage.getAppointmentsForDoctor(id).filter(function (a) { return a.status === "Pending" || a.status === "Accepted"; });
    var message = "Remove " + doctor.name + " (" + doctor.specialty + ")?\n\n" +
      "This deletes their doctor profile, their login account and their schedule. " +
      (upcoming.length
        ? upcoming.length + " upcoming appointment" + (upcoming.length === 1 ? "" : "s") + " will be cancelled, not deleted, so the history is kept."
        : "They have no upcoming appointments.") +
      "\n\nThis cannot be undone (except by Reset demo data in Settings).";
    if (!window.confirm(message)) return;
    storage.getScheduleForDoctor(id).forEach(function (s) { storage.deleteScheduleEntry(s.id); });
    storage.getAppointmentsForDoctor(id).forEach(function (a) {
      if (a.status === "Pending" || a.status === "Accepted") storage.updateAppointmentStatus(a.id, "Cancelled");
    });
    if (doctor.userId) storage.deleteUser(doctor.userId);
    storage.deleteDoctor(id);
    showNotice(doctor.name + " has been removed. Their upcoming appointments were cancelled.", true);
    renderDoctors();
    renderStats();
    renderUsers();
    renderAppointments();
  }

  /* ---------- Appointments: view all, filter, details ---------- */
  function fillAppointmentFilters() {
    if (!storage) return;
    var doctorSelect = document.getElementById("filter-doctor");
    if (doctorSelect && doctorSelect.options.length <= 1) {
      storage.getDoctors().forEach(function (d) {
        var option = document.createElement("option");
        option.value = String(d.id);
        option.textContent = d.name;
        doctorSelect.appendChild(option);
      });
    }
    var patientSelect = document.getElementById("filter-patient");
    if (patientSelect && patientSelect.options.length <= 1) {
      storage.getPatients().forEach(function (p) {
        var option = document.createElement("option");
        option.value = String(p.id);
        option.textContent = p.name;
        patientSelect.appendChild(option);
      });
    }
  }

  function renderAppointments() {
    var tbody = document.getElementById("appointments-body");
    if (!tbody) return;
    var doctorFilter = "";
    var patientFilter = "";
    var statusFilter = "";
    var doctorSelect = document.getElementById("filter-doctor");
    var patientSelect = document.getElementById("filter-patient");
    var statusSelect = document.getElementById("filter-status");
    if (doctorSelect) doctorFilter = doctorSelect.value;
    if (patientSelect) patientFilter = patientSelect.value;
    if (statusSelect) statusFilter = statusSelect.value;
    var list = (window.MediBookAppointments ? window.MediBookAppointments.all() : []).filter(function (a) {
      var byDoctor = !doctorFilter || String(a.doctorId) === doctorFilter;
      var byPatient = !patientFilter || String(a.patientId) === patientFilter;
      var byStatus = !statusFilter || a.status === statusFilter;
      return byDoctor && byPatient && byStatus;
    });
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="empty-state__icon">📅</div><div class="empty-state__title">No appointments match these filters</div><p>Try a different doctor, patient or status.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (a) {
      return "<tr><td>" + a.patient + "</td><td>" + a.doctor + "</td><td>" + a.date + "</td><td>" + a.time + "</td><td>" +
        statusBadge(a.status) + '</td><td><button class="btn btn-outline btn-sm" type="button" data-details="' + a.id + '">Details</button></td></tr>';
    }).join("");
  }

  function showAppointmentDetails(id) {
    var appt = storage ? storage.getAppointmentById(id) : null;
    var box = document.getElementById("appointment-details");
    if (!appt || !box) return;
    var patient = storage.getPatientById(appt.patientId);
    box.innerHTML =
      "<h3>Appointment details</h3>" +
      "<p><strong>Patient:</strong> " + appt.patient + " (" + (appt.patientEmail || "—") + (patient && patient.phone ? ", " + patient.phone : "") + ")</p>" +
      "<p><strong>Doctor:</strong> " + appt.doctor + "</p>" +
      "<p><strong>Date:</strong> " + appt.date + "</p>" +
      "<p><strong>Time:</strong> " + appt.time + "</p>" +
      "<p><strong>Reason:</strong> " + (appt.reason || "General consultation") + "</p>" +
      "<p><strong>Status:</strong> " + appt.status + "</p>" +
      "<p><strong>Booked:</strong> " + (appt.createdAt || "—") + "</p>";
    box.classList.remove("hidden");
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- Start ---------- */
  function init() {
    if (!storage) return;
    /* Only admins manage the system. */
    if (window.MediBookAuth) {
      var user = window.MediBookAuth.getCurrentUser();
      if (user && user.role !== "admin") return;
    }
    renderStats();
    renderUsers();
    renderPatients();
    renderDoctors();
    fillAppointmentFilters();
    renderAppointments();
    var search = document.getElementById("user-search");
    if (search) search.addEventListener("input", renderUsers);
    var roleFilter = document.getElementById("user-role-filter");
    if (roleFilter) roleFilter.addEventListener("change", renderUsers);
    var patientSearch = document.getElementById("patient-search");
    if (patientSearch) patientSearch.addEventListener("input", renderPatients);
    ["filter-doctor", "filter-patient", "filter-status"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("change", renderAppointments);
    });
    var form = document.getElementById("doctor-form");
    if (form) form.addEventListener("submit", saveDoctor);
    var cancelForm = document.getElementById("doctor-form-cancel");
    if (cancelForm) cancelForm.addEventListener("click", resetDoctorForm);
    var resetButton = document.getElementById("reset-demo-data");
    if (resetButton) {
      resetButton.addEventListener("click", function () {
        if (!window.confirm("Reset all MediBook demo data? This deletes every registered account and restores the 9 demo accounts and sample data.")) return;
        storage.resetDemoData();
        renderStats();
        renderUsers();
        renderPatients();
        renderDoctors();
        renderAppointments();
        showNotice("Demo data has been reset. The 9 demo accounts are available again.", true);
      });
    }
    var settings = storage.getSettings ? storage.getSettings() : null;
    if (settings) {
      var setField = function (id, value) { var el = document.getElementById(id); if (el) el.value = value || ""; };
      setField("hospital-name", settings.hospitalName);
      setField("admin-email", settings.adminEmail);
      setField("booking-hours", settings.bookingHours);
    }
    var settingsSave = document.getElementById("settings-save");
    if (settingsSave) {
      settingsSave.addEventListener("click", function () {
        storage.saveSettings({
          hospitalName: getField("hospital-name") || "Lagos General Hospital",
          adminEmail: getField("admin-email"),
          bookingHours: getField("booking-hours")
        });
        showNotice("Settings saved.", true);
      });
    }
    document.addEventListener("click", function (event) {
      var edit = event.target.closest("[data-edit-doctor]");
      if (edit) { startEditDoctor(edit.getAttribute("data-edit-doctor")); return; }
      var remove = event.target.closest("[data-remove-doctor]");
      if (remove) { removeDoctor(remove.getAttribute("data-remove-doctor")); return; }
      var details = event.target.closest("[data-details]");
      if (details) { showAppointmentDetails(details.getAttribute("data-details")); }
    });
  }

  window.MediBookAdmin = {
    getCounts: getCounts,
    renderStats: renderStats,
    renderUsers: renderUsers,
    renderDoctors: renderDoctors,
    renderAppointments: renderAppointments,
    showAppointmentDetails: showAppointmentDetails,
    removeDoctor: removeDoctor,
    init: init
  };

  init();
})();
