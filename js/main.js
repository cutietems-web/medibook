/* ============================================================
   MediBook — js/main.js
   Shared UI for every page: navigation, sample-doctor
   rendering, doctor search, the Book Appointment button and
   placeholder interactions. Booking and dashboards live in
   their own files (appointments.js, doctor.js, patient.js,
   admin.js) and are wired up through storage.js.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Page protection ----------
     Dashboard pages carry data-role="admin|doctor|patient" on
     <body>. Anyone who is not logged in, or who has the wrong
     role, is sent away before the page is used. */
  var pageRole = document.body ? document.body.getAttribute("data-role") : null;
  var currentUser = null;
  if (pageRole && window.MediBookAuth) {
    currentUser = window.MediBookAuth.requireRole(pageRole);
    if (!currentUser) return; // requireRole already redirected
  } else if (window.MediBookAuth) {
    currentUser = window.MediBookAuth.getCurrentUser();
  }

  /* Show who is signed in, on dashboard sidebars. */
  var currentUserEl = document.getElementById("current-user");
  if (currentUserEl && currentUser) {
    var roleLabel = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
    currentUserEl.textContent = "Signed in as " + currentUser.name + " (" + roleLabel + ")";
  }

  /* Log Out buttons clear the session and go to the home page. */
  document.querySelectorAll("[data-logout]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (window.MediBookAuth) window.MediBookAuth.logout();
      else window.location.href = "index.html";
    });
  });

  /* Already logged in? The login and register pages send you
     straight to your dashboard instead of asking you to log in again. */
  var pageFile = (window.location.pathname || "").split("/").pop() || "index.html";
  if ((pageFile === "login.html" || pageFile === "register.html") && currentUser && window.MediBookAuth) {
    window.location.href = window.MediBookAuth.dashboardFor(currentUser.role);
    return;
  }

  /* On the landing page, logged-in visitors see their dashboard
     and a Log Out button instead of Login / Register. */
  if (pageFile === "index.html" && currentUser && window.MediBookAuth) {
    var navActions = document.querySelector(".nav-actions");
    if (navActions) {
      navActions.innerHTML =
        '<a class="btn btn-primary btn-sm" href="' + window.MediBookAuth.dashboardFor(currentUser.role) + '">My Dashboard</a>' +
        '<button class="btn btn-outline btn-sm" type="button" data-logout>Log Out</button>';
      navActions.querySelector("[data-logout]").addEventListener("click", function () {
        window.MediBookAuth.logout();
      });
    }
  }

  /* ---------- Mobile navigation toggle ---------- */
  var menuToggle = document.querySelector("[data-menu-toggle]");
  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      var links = document.querySelector(".nav-links");
      var actions = document.querySelector(".nav-actions");
      if (links) links.classList.toggle("open");
      if (actions) actions.classList.toggle("open");
    });
  }

  /* ---------- Placeholder notice helper ---------- */
  function showNotice(noticeId, message, isSuccess) {
    var notice = document.getElementById(noticeId);
    if (!notice) return;
    notice.textContent = message;
    notice.classList.add("show");
    if (isSuccess) notice.classList.add("success");
    else notice.classList.remove("success");
  }

  /* ---------- Book Appointment button ---------- */
  // Logged-in users go to the patient dashboard; everyone else
  // goes to the login page. Register is linked from there.
  document.querySelectorAll("[data-book-appointment]").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      if (window.MediBookAuth) window.MediBookAuth.goToBooking();
      else window.location.href = "login.html";
    });
  });

  /* ---------- Login form — checks the stored users ---------- */
  var loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = document.getElementById("email");
      var password = document.getElementById("password");
      var result = window.MediBookAuth
        ? window.MediBookAuth.login(email.value, password.value)
        : { ok: false, error: "Login is not available right now." };
      if (result.ok) {
        showNotice("form-notice", "Welcome back, " + result.user.name + "! Taking you to your dashboard…", true);
        setTimeout(function () { window.MediBookAuth.redirectAfterLogin(result.user); }, 900);
      } else {
        showNotice("form-notice", result.error);
      }
    });
  }

  /* ---------- Register form — adds a new user to LocalStorage ---------- */
  var signupForm = document.getElementById("signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var fullName = document.getElementById("full-name");
      var email = document.getElementById("email");
      var password = document.getElementById("password");
      var confirm = document.getElementById("confirm-password");
      var role = "patient";
      var picked = signupForm.querySelector('input[name="role"]:checked');
      if (picked) role = picked.value;
      var result = window.MediBookAuth
        ? window.MediBookAuth.registerUser(fullName.value, email.value, password.value, confirm.value, role)
        : { ok: false, error: "Registration is not available right now." };
      if (result.ok) {
        showNotice("form-notice", "Account created — welcome to MediBook, " + result.user.name + "! Taking you to your dashboard…", true);
        setTimeout(function () { window.location.href = window.MediBookAuth.dashboardFor(result.user.role); }, 900);
      } else {
        showNotice("form-notice", result.error);
      }
    });
  }

  /* ---------- Demo accounts on the login page ----------
     Click an account to fill the login form with it. */
  var demoBox = document.getElementById("demo-accounts");
  if (demoBox && window.MediBookStorage) {
    var demoPassword = window.MediBookStorage.demoPassword;
    demoBox.innerHTML = window.MediBookStorage.demoAccounts
      .map(function (account) {
        return '<button type="button" class="demo-account" data-email="' + account.email + '">' +
          "<strong>" + account.role + "</strong> — " + account.name + "<br>" + account.email +
          "</button>";
      })
      .join("");
    demoBox.addEventListener("click", function (event) {
      var button = event.target.closest("[data-email]");
      if (!button) return;
      var email = document.getElementById("email");
      var password = document.getElementById("password");
      if (email) email.value = button.getAttribute("data-email");
      if (password) password.value = demoPassword;
      showNotice("form-notice", "Demo account filled in — password is " + demoPassword + ". Click Login to continue.");
    });
  }

  /* ---------- Reset demo data (testing only) ---------- */
  document.querySelectorAll("[data-reset-demo]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (!window.confirm("Reset all MediBook demo data? This deletes every registered account and restores the 9 demo accounts.")) return;
      if (window.MediBookStorage) window.MediBookStorage.resetDemoData();
      showNotice("form-notice", "Demo data has been reset. The 9 demo accounts are available again.");
    });
  });

  /* ---------- Placeholder buttons (booking, approve, etc.) ---------- */
  function bindPlaceholders(scope) {
    scope.querySelectorAll("[data-placeholder]").forEach(function (button) {
      button.addEventListener("click", function (event) {
        if (event) event.preventDefault();
        var action = button.getAttribute("data-placeholder");
        showNotice("page-notice", action + " is not implemented in Phase 1 — this is a design preview only.");
        var notice = document.getElementById("page-notice");
        if (notice) notice.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }
  bindPlaceholders(document);

  /* ---------- Doctor cards ---------- */
  function initials(name) {
    return name
      .replace("Dr. ", "")
      .split(" ")
      .map(function (part) { return part.charAt(0); })
      .slice(0, 2)
      .join("");
  }

  function doctorCard(doctor, showBookButton) {
    var book = showBookButton
      ? '<button type="button" class="btn btn-green btn-sm" data-book-doctor="' + doctor.id + '">Book Appointment</button>'
      : '<a class="btn btn-outline btn-sm" href="doctor-profile.html?id=' + doctor.id + '">View Profile</a>';
    return (
      '<article class="card doctor-card">' +
        '<div class="avatar">' + initials(doctor.name) + "</div>" +
        "<h3>" + doctor.name + "</h3>" +
        '<span class="specialty">' + doctor.specialty + "</span>" +
        '<p class="meta">' + doctor.experience + " · " + doctor.location + "</p>" +
        '<p><span class="fee">' + doctor.fee + '</span> <span class="meta">per consultation</span> · <span class="rating">★ ' + doctor.rating + "</span></p>" +
        '<p class="meta">' + doctor.available + "</p>" +
        '<span><span class="tag">Available</span></span>' +
        '<div class="actions">' + book + ' <a class="btn btn-outline btn-sm" href="doctor-profile.html?id=' + doctor.id + '">View Profile</a></div>' +
      "</article>"
    );
  }

  function renderDoctors(container, doctors, showBookButton) {
    if (!container) return;
    if (!doctors.length) {
      container.innerHTML =
        '<div class="empty-state"><div class="empty-state__icon">🔍</div>' +
        '<div class="empty-state__title">No doctors found</div>' +
        "<p>Try a different name or specialty.</p></div>";
      return;
    }
    container.innerHTML = doctors
      .map(function (doctor) { return doctorCard(doctor, showBookButton); })
      .join("");
    bindPlaceholders(container);
  }

  /* First paint shows skeleton cards, then the real doctors —
     a visible loading state instead of a blank grid. */
  function renderDoctorsWithLoading(container, doctors, showBookButton) {
    if (!container) return;
    container.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () { renderDoctors(container, doctors, showBookButton); });
    } else {
      renderDoctors(container, doctors, showBookButton);
    }
  }

  var doctors = window.MediBookStorage
    ? window.MediBookStorage.getDoctors()
    : (window.MEDIBOOK_DATA ? window.MEDIBOOK_DATA.doctors : []);

  /* Featured doctors on the landing page (first 3). */
  renderDoctorsWithLoading(document.getElementById("doctor-grid"), doctors.slice(0, 3), false);

  /* Browse Doctors page (all doctors). */
  renderDoctorsWithLoading(document.getElementById("browse-doctors"), doctors, true);

  /* Shared rendering for the patient browse search (patient.js). */
  if (window.MediBookPatient) {
    window.MediBookPatient.renderDoctorCards = function (container, list) {
      renderDoctors(container, list, true);
    };
  }

  /* ---------- Search doctors (landing page) ---------- */
  var searchInput = document.getElementById("doctor-search");
  var specialtyFilter = document.getElementById("specialty-filter");
  var searchResults = document.getElementById("search-results");

  if (searchResults) {
    // Fill the specialty dropdown from the stored doctors.
    if (specialtyFilter && window.MediBookPatient) {
      window.MediBookPatient.getSpecialties().forEach(function (specialty) {
        var option = document.createElement("option");
        option.value = specialty;
        option.textContent = specialty;
        specialtyFilter.appendChild(option);
      });
    }
    renderDoctors(searchResults, doctors, true);

    var runSearch = function () {
      var results = window.MediBookPatient
        ? window.MediBookPatient.searchDoctors(searchInput ? searchInput.value : "", specialtyFilter ? specialtyFilter.value : "")
        : doctors;
      renderDoctors(searchResults, results, true);
    };
    if (searchInput) searchInput.addEventListener("input", runSearch);
    if (specialtyFilter) specialtyFilter.addEventListener("change", runSearch);
    var searchForm = document.getElementById("doctor-search-form");
    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        runSearch();
        searchResults.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  /* ---------- Doctor profile preview (doctor-profile.html?id=N) ---------- */
  var profileBox = document.getElementById("doctor-profile");
  if (profileBox) {
    var params = new URLSearchParams(window.location.search);
    var wantedId = parseInt(params.get("id") || "1", 10);
    var doctor = window.MediBookDoctor
      ? window.MediBookDoctor.getDoctorById(wantedId)
      : doctors[0];
    if (doctor) {
      document.getElementById("profile-name").textContent = doctor.name;
      document.getElementById("profile-specialty").textContent = doctor.specialty;
      document.getElementById("profile-avatar").textContent = initials(doctor.name);
      document.getElementById("profile-meta").textContent =
        doctor.experience + " · " + doctor.location;
      document.getElementById("profile-fee").textContent = doctor.fee;
      document.getElementById("profile-rating").textContent = doctor.rating;
      document.getElementById("profile-schedule").textContent = doctor.available;
      var bookLink = document.getElementById("profile-book");
      if (bookLink) bookLink.href = "patient-browse.html?doctor=" + doctor.id;
      /* Available days and times, read live from the doctor's schedule. */
      var slotsBox = document.getElementById("profile-slots");
      if (slotsBox && window.MediBookStorage) {
        var schedules = window.MediBookStorage.getScheduleForDoctor(doctor.id);
        slotsBox.innerHTML = schedules.length
          ? schedules.map(function (s) { return '<span class="slot">' + s.day.slice(0, 3) + " " + s.startTime + " – " + s.endTime + "</span>"; }).join("")
          : "<p>This doctor has no working days set yet.</p>";
      }
    }
  }
})();
