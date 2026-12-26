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
      item.setAttribute("aria-pressed", item === target ? "true" : "false");
    });
  }

  var CHART_DATA = {
    moisture: { caption: "Soil moisture (%)", ariaBase: "Soil moisture chart", color: "#00BC7D", unit: "%", min: 0, max: 100, threshold: null, axis: [100, 75, 50, 25], series: { "7": [58, 61, 64, 63, 68, 70, 71], "30": [52, 55, 57, 60, 59, 62, 64, 63, 66, 68] } },
    water: { caption: "Water level (cm)", ariaBase: "Water level chart", color: "#3D86FE", unit: "cm", min: 45, max: 90, threshold: 80, axis: [90, 75, 60, 45], series: { "7": [54, 58, 64, 68, 76, 82, 88], "30": [46, 50, 54, 58, 62, 66, 70, 74, 82, 88] } },
    temperature: { caption: "Soil temperature (°C)", ariaBase: "Soil temperature chart", color: "#E6A826", unit: "°C", min: 20, max: 35, threshold: null, axis: [35, 30, 25, 20], series: { "7": [26, 27, 26.5, 28, 27.5, 28.2, 28.4], "30": [25, 26, 25.5, 27, 26.8, 27.4, 28, 27.6, 28.1, 28.4] } },
    rainfall: { caption: "Rainfall (mm)", ariaBase: "Rainfall chart", color: "#00B8DB", unit: "mm", min: 0, max: 20, threshold: null, axis: [20, 15, 10, 5], series: { "7": [0, 2, 0, 4, 1, 3, 6], "30": [0, 1, 0, 3, 2, 0, 4, 2, 3, 6] } }
  };

  function chartPoint(value, min, max, index, count) {
    return {
      x: 42 + index * (306 / (count - 1)),
      y: 190 - ((value - min) / (max - min)) * 166
    };
  }

  function updateDashboardChart(chartCard) {
    var metricButton = chartCard.querySelector('[data-chart-controls="metric"] button.on');
    var rangeButton = chartCard.querySelector('[data-chart-controls="range"] button.on');
    if (!metricButton || !rangeButton) return;
    var metric = CHART_DATA[metricButton.dataset.metric];
    if (!metric) return;
    var rangeKey = rangeButton.dataset.rangeKey;
    var values = metric.series[rangeKey];
    var points = values.map(function (value, index) {
      return chartPoint(value, metric.min, metric.max, index, values.length);
    });
    var linePath = points.map(function (point, index) {
      return (index ? "L" : "M") + point.x.toFixed(1) + " " + point.y.toFixed(1);
    }).join(" ");
    var lineEl = chartCard.querySelector("#chartLinePath");
    var areaEl = chartCard.querySelector("#chartAreaPath");
    if (lineEl) {
      lineEl.setAttribute("d", linePath);
      lineEl.setAttribute("stroke", metric.color);
    }
    if (areaEl) areaEl.setAttribute("d", linePath + " L348 190 L42 190 Z");
    chartCard.querySelectorAll("#chartGradient stop").forEach(function (stop) {
      stop.setAttribute("stop-color", metric.color);
    });
    var pointsGroup = chartCard.querySelector("#chartPoints");
    if (pointsGroup) {
      pointsGroup.innerHTML = "";
      points.forEach(function (point, index) {
        var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", point.x.toFixed(1));
        circle.setAttribute("cy", point.y.toFixed(1));
        if (index === points.length - 1) {
          circle.setAttribute("r", "5");
          circle.setAttribute("fill", "#fff");
          circle.setAttribute("stroke", "#9CA3AF");
          circle.setAttribute("stroke-width", "2.5");
        } else {
          circle.setAttribute("r", "4");
          circle.setAttribute("fill", metric.color);
        }
        pointsGroup.appendChild(circle);
      });
    }
    var axisY = chartCard.querySelector("#chartAxisY");
    if (axisY) {
      axisY.innerHTML = "";
      metric.axis.forEach(function (value, index) {
        var text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", "8");
        text.setAttribute("y", String(32 + index * 50));
        text.textContent = String(value);
        axisY.appendChild(text);
      });
    }
    var axisX = chartCard.querySelector("#chartAxisX");
    if (axisX) {
      axisX.innerHTML = "";
      var labels = rangeKey === "30" ? ["Day 1", "Day 10", "Day 20", "Day 30"] : ["Mon", "Wed", "Fri", "Sun"];
      var indexes = rangeKey === "30" ? [0, 3, 6, 9] : [0, 2, 4, 6];
      labels.forEach(function (label, labelIndex) {
        var point = points[indexes[labelIndex]];
        var text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", point.x.toFixed(1));
        text.setAttribute("y", "210");
        text.setAttribute("text-anchor", labelIndex === 0 ? "start" : (labelIndex === labels.length - 1 ? "end" : "middle"));
        text.textContent = label;
        axisX.appendChild(text);
      });
    }
    var threshold = chartCard.querySelector("#thresholdGroup");
    if (threshold) {
      if (metric.threshold === null) {
        threshold.style.display = "none";
      } else {
        threshold.style.display = "";
        var thresholdY = 190 - ((metric.threshold - metric.min) / (metric.max - metric.min)) * 166;
        var thresholdLine = chartCard.querySelector("#thresholdLine");
        var thresholdLabel = chartCard.querySelector("#thresholdLabel");
        if (thresholdLine) {
          thresholdLine.setAttribute("d", "M42 " + thresholdY.toFixed(1) + "H348");
        }
        if (thresholdLabel) {
          thresholdLabel.setAttribute("y", (thresholdY - 8).toFixed(1));
          thresholdLabel.textContent = "Upper threshold " + metric.threshold + " cm";
        }
      }
    }
    var caption = chartCard.querySelector("#chartCaption");
    if (caption) caption.textContent = "Updated at 09:41 · " + rangeButton.dataset.rangeCaption + " · offline data";
    var legendMetric = chartCard.querySelector("#chartLegendMetric");
    if (legendMetric) legendMetric.textContent = metric.caption;
    var lastValue = chartCard.querySelector("#chartLastValue");
    var last = values[values.length - 1];
    if (lastValue) lastValue.textContent = "Last " + last + metric.unit;
    var swatch = chartCard.querySelector("#chartSwatch");
    if (swatch) swatch.style.background = metric.color;
    var chart = chartCard.querySelector("#dashboardChart");
    if (chart) {
      var aria = metric.ariaBase + " " + rangeButton.dataset.rangeAria + ", last value " + last + metric.unit;
      if (metric.threshold !== null && last >= metric.threshold) aria += ", exceeding the " + metric.threshold + " cm upper threshold";
      chart.setAttribute("aria-label", aria);
    }
    var lastTime = chartCard.querySelector("#chartLastTime");
    if (lastTime) lastTime.setAttribute("y", Math.max(14, points[points.length - 1].y - 10).toFixed(1));
  }

  function initSegmented() {
    document.querySelectorAll("[data-segmented]").forEach(function (group) {
      group.setAttribute("role", "group");
      group.querySelectorAll("button").forEach(function (button) {
        button.setAttribute("aria-pressed", button.classList.contains("on") ? "true" : "false");
        button.addEventListener("click", function () {
          setActiveWithin(group, "button", button);
          var label = group.getAttribute("data-label-target");
          var output = label ? document.getElementById(label) : null;
          if (output) output.textContent = button.textContent.trim();
          var chartCard = group.closest(".chart-card");
          if (chartCard) updateDashboardChart(chartCard);
          group.dispatchEvent(new CustomEvent("segmentchange", { bubbles: true, detail: { value: button.dataset.value || button.textContent.trim() } }));
        });
      });
    });
  }

  function initAlertFilters() {
    var chips = document.querySelectorAll("[data-alert-filter]");
    var search = document.querySelector("[data-alert-search]");
    if (!chips.length && !search) return;
    var cards = document.querySelectorAll("[data-alert-priority]");
    var empty = document.getElementById("alertFilterEmpty");
    var dot = document.querySelector("[data-filter-active-dot]");
    var statusBoxes = document.querySelectorAll("[data-filter-status]");
    var priorityBoxes = document.querySelectorAll("[data-filter-priority]");
    var kpiButtons = document.querySelectorAll("[data-alert-kpi-filter]");
    var resultStatus = document.querySelector("[data-alert-result-status]");
    var state = { statuses: null, syncOnly: false, priorities: null, query: "", preset: "" };
    function isDefault() {
      return !state.statuses && !state.syncOnly && !state.priorities && !state.query && !state.preset;
    }
    function syncSurfaces(visible) {
      kpiButtons.forEach(function (button) {
        var on = state.preset === button.getAttribute("data-alert-kpi-filter");
        button.classList.toggle("on", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      statusBoxes.forEach(function (box) {
        box.checked = state.statuses ? state.statuses.has(box.getAttribute("data-filter-status")) : false;
      });
      priorityBoxes.forEach(function (box) {
        box.checked = state.priorities ? state.priorities.has(box.getAttribute("data-filter-priority")) : false;
      });
      if (resultStatus) {
        if (isDefault()) {
          resultStatus.hidden = true;
          resultStatus.textContent = "";
        } else {
          var label = state.preset === "open" ? "Open alerts" : state.preset === "high" ? "High priority alerts" : state.preset === "pending-sync" ? "Alerts pending sync" : "";
          resultStatus.textContent = "Showing " + visible + " of " + cards.length + " alerts" + (label ? " — " + label : "") + ".";
          resultStatus.hidden = false;
        }
      }
    }
    function render() {
      var visible = 0;
      cards.forEach(function (card) {
        var show = true;
        if (state.statuses && card.dataset.alertStatus && !state.statuses.has(card.dataset.alertStatus)) show = false;
        if (state.syncOnly && card.dataset.alertSync !== "pending") show = false;
        if (state.priorities && !state.priorities.has(card.dataset.alertPriority)) show = false;
        if (state.query && card.textContent.toLowerCase().indexOf(state.query) === -1) show = false;
        card.hidden = !show;
        if (show) visible++;
      });
      if (empty) empty.hidden = visible !== 0;
      if (dot) dot.hidden = isDefault();
      syncSurfaces(visible);
    }
    function setChip(value) {
      chips.forEach(function (chip) {
        var active = chip.getAttribute("data-alert-filter") === value;
        chip.classList.toggle("on", active);
        chip.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    function applyChipValue(value) {
      state.statuses = null;
      state.syncOnly = false;
      state.priorities = null;
      state.preset = "";
      if (value === "high") {
        state.priorities = new Set(["high"]);
        state.preset = "high";
      } else if (value === "pending-sync") {
        state.syncOnly = true;
        state.preset = "pending-sync";
      } else if (value === "open") {
        state.statuses = new Set(["new", "pending", "in-progress"]);
        state.preset = "open";
      } else if (value !== "all") {
        state.statuses = new Set([value]);
      }
      setChip(value);
      render();
    }
    function resetAll() {
      state = { statuses: null, syncOnly: false, priorities: null, query: "", preset: "" };
      if (search) search.value = "";
      statusBoxes.forEach(function (box) {
        box.checked = false;
      });
      priorityBoxes.forEach(function (box) {
        box.checked = false;
      });
      setChip("all");
      render();
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyChipValue(chip.getAttribute("data-alert-filter"));
      });
    });
    kpiButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-alert-kpi-filter");
        applyChipValue(state.preset === value ? "all" : value);
      });
    });
    if (search) {
      search.addEventListener("input", function () {
        state.query = search.value.trim().toLowerCase();
        render();
      });
    }
    document.querySelectorAll("[data-alert-filter-reset]").forEach(function (button) {
      button.addEventListener("click", resetAll);
    });
    var applyBtn = document.getElementById("alertFilterApply");
    if (applyBtn) {
      applyBtn.addEventListener("click", function () {
        var prios = new Set();
        priorityBoxes.forEach(function (box) {
          if (box.checked) prios.add(box.getAttribute("data-filter-priority"));
        });
        state.priorities = prios.size ? prios : null;
        var stats = [];
        statusBoxes.forEach(function (box) {
          if (box.checked) stats.push(box.getAttribute("data-filter-status"));
        });
        state.statuses = stats.length ? new Set(stats) : null;
        state.syncOnly = false;
        state.preset = "";
        setChip(stats.length === 1 ? stats[0] : "all");
        render();
        closeOverlay(document.getElementById("alertFilterSheet"));
      });
    }
    var resetBtn = document.getElementById("alertFilterReset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        resetAll();
        closeOverlay(document.getElementById("alertFilterSheet"));
      });
    }
    setChip("all");
    render();
  }

  function initChips() {
    document.querySelectorAll("[data-chip-toggle]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        chip.classList.toggle("on");
        chip.setAttribute("aria-pressed", chip.classList.contains("on") ? "true" : "false");
      });
    });
  }

  var lastOverlayTrigger = null;

  function openOverlay(id, trigger) {
    var el = document.getElementById(id);
    if (!el) return;
    lastOverlayTrigger = trigger || document.activeElement;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    if (!el.dataset.trapBound) {
      el.dataset.trapBound = "true";
      el.addEventListener("keydown", function (event) {
        if (event.key !== "Tab") return;
        var focusables = el.querySelectorAll("button, input, a[href], [tabindex]:not([tabindex='-1'])");
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }
    var target = el.querySelector("[data-autofocus]") || el.querySelector("button, input");
    if (target) target.focus();
  }

  function closeOverlay(el) {
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
    if (lastOverlayTrigger && document.contains(lastOverlayTrigger)) lastOverlayTrigger.focus();
    lastOverlayTrigger = null;
  }

  function initOverlays() {
    document.querySelectorAll("[data-open-overlay]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openOverlay(trigger.getAttribute("data-open-overlay"), trigger);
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
    stationName: "Sebangau Peatland Monitoring Station"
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
    var emailInput = document.getElementById("loginEmail");
    var passwordInput = document.getElementById("loginPassword");
    function fillDemoPassword() {
      if (!emailInput || !passwordInput) return;
      var emailValue = emailInput.value.trim().toLowerCase();
      if (emailValue === DEMO_ACCOUNT.email) {
        passwordInput.value = DEMO_ACCOUNT.password;
        fieldError(passwordInput, "");
      } else if (passwordInput.value === DEMO_ACCOUNT.password) {
        passwordInput.value = "";
      }
    }
    if (emailInput) {
      emailInput.addEventListener("input", fillDemoPassword);
      emailInput.addEventListener("change", fillDemoPassword);
      fillDemoPassword();
    }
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
        fieldError(email, "Enter a valid email address.");
        valid = false;
        failedLabels.push("Email");
        if (!firstInvalid) firstInvalid = email;
      } else {
        fieldError(email, "");
      }
      if (password.value.length < 8) {
        fieldError(password, "Password must be at least 8 characters.");
        valid = false;
        failedLabels.push("Password");
        if (!firstInvalid) firstInvalid = password;
      } else {
        fieldError(password, "");
      }
      if (valid && (emailValue !== DEMO_ACCOUNT.email || password.value !== DEMO_ACCOUNT.password)) {
        fieldError(password, "Demo email or password does not match.");
        valid = false;
        failedLabels.push("Email atau password demo");
        if (!firstInvalid) firstInvalid = password;
      }
      if (!valid) {
        var summaryText = summary.querySelector("span");
        if (summaryText) summaryText.textContent = "Check again: " + failedLabels.join(", ") + ".";
      }
      summary.classList.toggle("show", !valid);
      if (!valid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      button.textContent = "Checking credentials…";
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
        button.textContent = "Login";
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
        state.innerHTML = "<span>Pending Sync.</span> Resolution saved locally; it will be sent once online with the same clientItemId.";
      }
      showToast("Resolution saved as Pending Sync");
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
      if (!current.value) { fieldError(current, "Current password is required."); valid = false; } else fieldError(current, "");
      if (next.value.length < 8) { fieldError(next, "New password must be at least 8 characters."); valid = false; } else fieldError(next, "");
      if (confirm.value !== next.value) { fieldError(confirm, "Password confirmation does not match."); valid = false; } else fieldError(confirm, "");
      if (valid) showToast("Password updated. Please log in again on this device.");
    });
  }

  function initSyncActions() {
    document.querySelectorAll("[data-fake-sync]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (button.disabled) return;
        var oldText = button.textContent;
        button.disabled = true;
        button.textContent = "Syncing…";
        window.setTimeout(function () {
          button.disabled = false;
          button.textContent = oldText;
          showToast("Sync complete. Latest data is stored locally.");
          var stamp = document.getElementById("lastSyncStamp");
          if (stamp) stamp.textContent = "Just now";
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
        button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyDemoSession();
    initSegmented();
    document.querySelectorAll(".chart-card").forEach(updateDashboardChart);
    initAlertFilters();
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
