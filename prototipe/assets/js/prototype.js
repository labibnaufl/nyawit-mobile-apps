(function () {
  "use strict";

  function showToast(message) {
    var toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toast._hideTimer);
    toast._hideTimer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2300);
  }

  function setActiveWithin(container, selector, target) {
    container.querySelectorAll(selector).forEach(function (item) {
      item.classList.toggle("on", item === target);
      item.setAttribute("aria-selected", item === target ? "true" : "false");
    });
  }

  function initSegmented() {
    document.querySelectorAll("[data-segmented]").forEach(function (group) {
      group.setAttribute("role", "tablist");
      group.querySelectorAll("button").forEach(function (button) {
        button.setAttribute("role", "tab");
        button.addEventListener("click", function () {
          setActiveWithin(group, "button", button);
          var label = group.getAttribute("data-label-target");
          var output = label ? document.getElementById(label) : null;
          if (output) output.textContent = button.textContent.trim();
          group.dispatchEvent(new CustomEvent("segmentchange", { bubbles: true, detail: { value: button.dataset.value || button.textContent.trim() } }));
        });
      });
    });
  }

  function initChips() {
    document.querySelectorAll("[data-chip-toggle]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        chip.classList.toggle("on");
        chip.setAttribute("aria-pressed", chip.classList.contains("on") ? "true" : "false");
      });
    });
  }

  function openOverlay(id) {
    var el = document.getElementById(id);
    if (el) el.classList.add("open");
  }

  function closeOverlay(el) {
    if (el) el.classList.remove("open");
  }

  function initOverlays() {
    document.querySelectorAll("[data-open-overlay]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openOverlay(trigger.getAttribute("data-open-overlay"));
      });
    });
    document.querySelectorAll(".scrim, .modal-wrap").forEach(function (scrim) {
      scrim.addEventListener("click", function (event) {
        if (event.target === scrim) closeOverlay(scrim);
      });
    });
    document.querySelectorAll("[data-close-overlay]").forEach(function (button) {
      button.addEventListener("click", function () {
        closeOverlay(button.closest(".scrim, .modal-wrap"));
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        document.querySelectorAll(".scrim.open, .modal-wrap.open").forEach(closeOverlay);
      }
    });
  }

  function fieldError(input, message) {
    var field = input.closest(".field");
    if (!field) return;
    var error = field.querySelector(".field-error");
    input.classList.toggle("err", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (message) {
      if (!error) {
        error = document.createElement("p");
        error.className = "field-error";
        field.appendChild(error);
      }
      error.id = input.id + "Error";
      error.textContent = message;
      error.classList.add("show");
      error.setAttribute("role", "alert");
      input.setAttribute("aria-describedby", error.id);
    } else if (error) {
      error.remove();
      input.removeAttribute("aria-describedby");
    }
  }

  var DEMO_ACCOUNT = {
    email: "admin.sebangau@lpa.id",
    password: "AdminLokasi@LPA123",
    name: "Admin Lokasi Sebangau",
    role: "ADMIN_LOCATION",
    stationId: "station-lpa-001",
    stationName: "Stasiun Pemantauan Lahan Gambut Sebangau"
  };

  function applyDemoSession() {
    var raw = window.sessionStorage.getItem("nyawitPrototypeSession");
    if (!raw) return;
    var session;
    try {
      session = JSON.parse(raw);
    } catch (error) {
      return;
    }
    document.querySelectorAll("[data-demo-station]").forEach(function (el) {
      el.textContent = session.stationName;
    });
    document.querySelectorAll("[data-demo-user]").forEach(function (el) {
      el.textContent = session.name;
    });
    document.querySelectorAll("[data-demo-email]").forEach(function (el) {
      el.textContent = session.email;
    });
  }

  function initLoginForm() {
    var form = document.getElementById("loginForm");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = document.getElementById("loginEmail");
      var password = document.getElementById("loginPassword");
      var summary = document.getElementById("loginError");
      var valid = true;
      var failedLabels = [];
      var firstInvalid = null;
      var emailValue = email.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
        fieldError(email, "Masukkan alamat email yang valid.");
        valid = false;
        failedLabels.push("Email");
        if (!firstInvalid) firstInvalid = email;
      } else {
        fieldError(email, "");
      }
      if (password.value.length < 8) {
        fieldError(password, "Password minimal 8 karakter.");
        valid = false;
        failedLabels.push("Password");
        if (!firstInvalid) firstInvalid = password;
      } else {
        fieldError(password, "");
      }
      if (valid && (emailValue !== DEMO_ACCOUNT.email || password.value !== DEMO_ACCOUNT.password)) {
        fieldError(password, "Email atau password demo tidak cocok.");
        valid = false;
        failedLabels.push("Email atau password demo");
        if (!firstInvalid) firstInvalid = password;
      }
      if (!valid) {
        var summaryText = summary.querySelector("span");
        if (summaryText) summaryText.textContent = "Periksa kembali: " + failedLabels.join(", ") + ".";
      }
      summary.classList.toggle("show", !valid);
      if (!valid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      button.textContent = "Memeriksa kredensial…";
      window.setTimeout(function () {
        window.sessionStorage.setItem("nyawitPrototypeSession", JSON.stringify({
          email: DEMO_ACCOUNT.email,
          name: DEMO_ACCOUNT.name,
          role: DEMO_ACCOUNT.role,
          stationId: DEMO_ACCOUNT.stationId,
          stationName: DEMO_ACCOUNT.stationName,
          loggedInAt: new Date().toISOString()
        }));
        button.disabled = false;
        button.textContent = "Masuk";
        window.location.href = "dashboard.html";
      }, 650);
    });
  }

  function initResolveForm() {
    var form = document.getElementById("resolveForm");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var note = document.getElementById("resolutionNote");
      if (!note.value.trim()) {
        fieldError(note, "Catatan penyelesaian wajib diisi.");
        note.focus();
        return;
      }
      fieldError(note, "");
      var state = document.getElementById("resolveState");
      if (state) {
        state.classList.remove("show");
        state.classList.add("show", "banner", "banner-success");
        state.innerHTML = "<strong>Menunggu Sinkronisasi.</strong> Penyelesaian disimpan lokal dan akan terkirim saat online dengan clientItemId yang sama.";
      }
      showToast("Penyelesaian disimpan sebagai Menunggu Sinkronisasi");
    });
  }

  function initPasswordForm() {
    var form = document.getElementById("passwordForm");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var current = document.getElementById("currentPassword");
      var next = document.getElementById("newPassword");
      var confirm = document.getElementById("confirmPassword");
      var valid = true;
      if (!current.value) { fieldError(current, "Password saat ini wajib diisi."); valid = false; } else fieldError(current, "");
      if (next.value.length < 8) { fieldError(next, "Password baru minimal 8 karakter."); valid = false; } else fieldError(next, "");
      if (confirm.value !== next.value) { fieldError(confirm, "Konfirmasi password belum sama."); valid = false; } else fieldError(confirm, "");
      if (valid) showToast("Password diperbarui. Silakan masuk ulang di perangkat ini.");
    });
  }

  function initSyncActions() {
    document.querySelectorAll("[data-fake-sync]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (button.disabled) return;
        var oldText = button.textContent;
        button.disabled = true;
        button.textContent = "Menyinkronkan…";
        window.setTimeout(function () {
          button.disabled = false;
          button.textContent = oldText;
          showToast("Sinkronisasi selesai. Data terbaru sudah tersimpan lokal.");
          var stamp = document.getElementById("lastSyncStamp");
          if (stamp) stamp.textContent = "Baru saja";
        }, 900);
      });
    });
  }

  function initPasswordVisibility() {
    document.querySelectorAll("[data-toggle-password]").forEach(function (button) {
      button.addEventListener("click", function () {
        var input = document.getElementById(button.getAttribute("data-toggle-password"));
        if (!input) return;
        var visible = input.type === "password";
        input.type = visible ? "text" : "password";
        button.setAttribute("aria-label", visible ? "Sembunyikan password" : "Lihat password");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyDemoSession();
    initSegmented();
    initChips();
    initOverlays();
    initLoginForm();
    initResolveForm();
    initPasswordForm();
    initSyncActions();
    initPasswordVisibility();
  });

  window.NyawitPrototype = { toast: showToast };
})();
