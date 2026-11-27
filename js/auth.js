/* ============================================================
   MediBook — js/auth.js
   Demo authentication (LocalStorage only, no server).
   All user data lives in js/storage.js — this file only checks
   credentials, manages the session and protects pages. It never
   reads or writes localStorage keys directly.

   SECURITY: this is a school demo. Passwords are stored in plain
   text in the browser and anyone with the device can read them.
   A frontend role check also cannot stop a determined user from
   reading stored data — it only keeps honest navigation honest.
   Never use this for a real healthcare website.
   ============================================================ */

(function () {
  "use strict";

  var storage = window.MediBookStorage;

  /* Pages each role is allowed to open. Anything else sends the
     user to their own dashboard. */
  var ROLE_PAGES = {
    admin: ["admin-dashboard.html", "admin-doctors.html", "admin-patients.html", "admin-appointments.html", "admin-settings.html"],
    doctor: ["doctor-dashboard.html", "doctor-settings.html"],
    patient: ["patient-dashboard.html", "patient-browse.html", "patient-appointments.html", "patient-history.html", "patient-settings.html"]
  };
  var PUBLIC_PAGES = ["index.html", "login.html", "register.html", "doctor-profile.html"];

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MIN_PASSWORD_LENGTH = 8;

  /* ---------------- Validation ---------------- */
  function isValidEmail(email) {
    return EMAIL_PATTERN.test((email || "").trim());
  }

  function validateLogin(email, password) {
    if (!email || !email.trim()) return "Please enter your email address.";
    if (!isValidEmail(email)) return "That email address does not look right. Please check it and try again.";
    if (!password) return "Please enter your password.";
    return null;
  }

  function validateRegistration(name, email, password, confirmPassword, role) {
    if (!name || !name.trim()) return "Please enter your full name.";
    if (!email || !email.trim()) return "Please enter your email address.";
    if (!isValidEmail(email)) return "That email address does not look right. Please check it and try again.";
    if (!password) return "Please choose a password.";
    if (password.length < MIN_PASSWORD_LENGTH) return "Your password needs at least " + MIN_PASSWORD_LENGTH + " characters.";
    if (password !== confirmPassword) return "Passwords do not match. Please check and try again.";
    if (role !== "doctor" && role !== "patient") return "You can only register as a Doctor or Patient. Admin accounts are not created through public registration.";
    return null;
  }

  /* ---------------- Session ---------------- */
  /* The session is just the logged-in user, without the password.
     It lives in LocalStorage, so refreshing the page keeps you
     logged in until you log out. */
  function getCurrentUser() {
    return storage ? storage.getSession() : null;
  }

  function isAuthenticated() {
    return getCurrentUser() !== null;
  }

  function setSession(user) {
    return storage ? storage.setSession(user) : false;
  }

  /* ---------------- Login / registration ---------------- */
  /* Check an email + password against the stored users.
     Returns { ok: true, user } on success, or { ok: false, error }. */
  function login(email, password) {
    var error = validateLogin(email, password);
    if (error) return { ok: false, error: error };
    var user = storage ? storage.getUserByEmail(email) : null;
    if (!user) return { ok: false, error: "No account found for that email. Please check it, or register a new account." };
    if (user.password !== password) return { ok: false, error: "Incorrect password. Please try again." };
    setSession(user);
    return { ok: true, user: user };
  }

  /* Create a new account. Returns { ok: true, user } or { ok: false, error }. */
  function registerUser(name, email, password, confirmPassword, role) {
    var error = validateRegistration(name, email, password, confirmPassword, role);
    if (error) return { ok: false, error: error };
    if (!storage) return { ok: false, error: "Storage is not available. Please try again." };
    if (storage.getUserByEmail(email)) {
      return { ok: false, error: "An account with that email already exists. Please log in instead." };
    }
    var user = storage.addUser({
      name: name.trim(),
      email: email.trim(),
      password: password,
      role: role,
      registrationDate: new Date().toISOString().slice(0, 10)
    });
    /* A matching profile, so the new account appears in the lists. */
    if (role === "patient") {
      var patient = storage.addPatient({ userId: user.id, name: name.trim(), email: email.trim(), phone: "", lastVisit: "—" });
      storage.updateUser(user.id, { profileId: patient.id });
      user.profileId = patient.id;
    } else {
      var doctor = storage.addDoctor({ userId: user.id, name: "Dr. " + name.trim(), specialty: "General Physician", experience: "New doctor", location: "Lagos General Hospital", fee: "₦15,000", rating: "New", available: "To be set", email: email.trim() });
      storage.updateUser(user.id, { profileId: doctor.id });
      user.profileId = doctor.id;
    }
    setSession(user);
    return { ok: true, user: user };
  }

  function logout() {
    if (storage) storage.clearSession();
    window.location.href = "index.html";
  }

  /* ---------------- Redirects ---------------- */
  function dashboardFor(role) {
    if (role === "admin") return "admin-dashboard.html";
    if (role === "doctor") return "doctor-dashboard.html";
    return "patient-dashboard.html";
  }

  function currentPage() {
    var path = window.location.pathname || "";
    var file = path.split("/").pop();
    return file || "index.html";
  }

  function pageAllowedFor(page, role) {
    if (PUBLIC_PAGES.indexOf(page) !== -1) return true;
    return (ROLE_PAGES[role] || []).indexOf(page) !== -1;
  }

  /* After login, go to the page the user originally asked for
     (?next=...), when their role is allowed to open it;
     otherwise go to their own dashboard. */
  function redirectAfterLogin(user) {
    var params = new URLSearchParams(window.location.search);
    var next = params.get("next");
    if (next && pageAllowedFor(next, user.role)) {
      window.location.href = next;
    } else {
      window.location.href = dashboardFor(user.role);
    }
  }

  /* Book Appointment rule: logged-in users go to the patient
     dashboard; everyone else goes to the login page. */
  function goToBooking() {
    window.location.href = isAuthenticated() ? "patient-dashboard.html" : "login.html";
  }

  /* ---------------- Page protection ----------------
     Call from a protected page (main.js does this from the
     page's data-role attribute). Returns the logged-in user,
     or sends the visitor away and returns null. */
  function requireAuth() {
    var user = getCurrentUser();
    if (!user) {
      var next = currentPage();
      window.location.href = next === "index.html" ? "login.html" : "login.html?next=" + encodeURIComponent(next);
      return null;
    }
    return user;
  }

  function requireRole(role) {
    var user = requireAuth();
    if (!user) return null;
    if (user.role !== role) {
      window.location.href = dashboardFor(user.role);
      return null;
    }
    return user;
  }

  window.MediBookAuth = {
    getCurrentUser: getCurrentUser,
    isAuthenticated: isAuthenticated,
    setSession: setSession,
    login: login,
    registerUser: registerUser,
    logout: logout,
    dashboardFor: dashboardFor,
    redirectAfterLogin: redirectAfterLogin,
    goToBooking: goToBooking,
    requireAuth: requireAuth,
    requireRole: requireRole,
    isValidEmail: isValidEmail,
    pageAllowedFor: pageAllowedFor
  };
})();
