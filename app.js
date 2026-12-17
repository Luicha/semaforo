"use strict";

const PHASE_DURATION_MS = 20_000;

/**
 * Counter-clockwise signal sequence around Centenario & Sarmiento:
 * 0: Sarmiento  South -> North  (Bottom-Right approach, heading North)
 * 1: Centenario East  -> West   (Top-Right approach, heading West)
 * 2: Sarmiento  North -> South  (Top-Left approach, heading South)
 * 3: Centenario West  -> East   (Bottom-Left approach, heading East)
 */
const PHASES = [
  {
    id: 0,
    street: "Sarmiento",
    shortDir: "S \u2192 N",
    fullDir: "South to North",
    arrow: "\u2191",
  },
  {
    id: 1,
    street: "Centenario",
    shortDir: "E \u2192 W",
    fullDir: "East to West",
    arrow: "\u2190",
  },
  {
    id: 2,
    street: "Sarmiento",
    shortDir: "N \u2192 S",
    fullDir: "North to South",
    arrow: "\u2193",
  },
  {
    id: 3,
    street: "Centenario",
    shortDir: "W \u2192 E",
    fullDir: "West to East",
    arrow: "\u2192",
  },
];

const CYCLE_DURATION_MS = PHASES.length * PHASE_DURATION_MS; // 80,000 ms
const RED_DURATION_MS = CYCLE_DURATION_MS - PHASE_DURATION_MS; // 60,000 ms

<<<<<<< HEAD
// Reference anchor: Sarmiento (North -> South) green on 17/12/2026 at 11:51:00 local time
=======
// Reference anchor: Sarmiento (South -> North) green on 17/12/2026 at 18:00:00 local time
>>>>>>> b4e7375ad819aad74e55fd61a16a7d49ab318b87
const ANCHOR_DATE = new Date(2026, 11, 17, 11, 51, 0, 0);
const ANCHOR_MS = ANCHOR_DATE.getTime();
const ANCHOR_PHASE_INDEX = 2; // Phase 2: Sarmiento North -> South

/**
 * Compute exact traffic light cycle state for a given Date.
 */
function getCycleState(date) {
  const diffMs = date.getTime() - ANCHOR_MS;
  const shiftedMs = diffMs + ANCHOR_PHASE_INDEX * PHASE_DURATION_MS;
  const cycleElapsedMs =
    ((shiftedMs % CYCLE_DURATION_MS) + CYCLE_DURATION_MS) % CYCLE_DURATION_MS;

  const activeIndex = Math.floor(cycleElapsedMs / PHASE_DURATION_MS);
  const phaseElapsedMs = cycleElapsedMs - activeIndex * PHASE_DURATION_MS;
  const phaseRemainingMs = PHASE_DURATION_MS - phaseElapsedMs;
  const remainingSec = Math.ceil(phaseRemainingMs / 1000);
  const nextIndex = (activeIndex + 1) % PHASES.length;

  const lights = PHASES.map((phase, idx) => {
    const isGreen = idx === activeIndex;
    if (isGreen) {
      return {
        ...phase,
        isGreen: true,
        remainingMs: phaseRemainingMs,
        remainingSec,
        barFraction: phaseRemainingMs / PHASE_DURATION_MS,
      };
    }

    const stepsAhead = (idx - activeIndex + PHASES.length) % PHASES.length;
    const msUntilGreen = phaseRemainingMs + (stepsAhead - 1) * PHASE_DURATION_MS;
    const secUntilGreen = Math.ceil(msUntilGreen / 1000);

    return {
      ...phase,
      isGreen: false,
      msUntilGreen,
      secUntilGreen,
      barFraction: Math.max(0, Math.min(1, 1 - msUntilGreen / RED_DURATION_MS)),
    };
  });

  return {
    date,
    cycleElapsedMs,
    cycleProgress: cycleElapsedMs / CYCLE_DURATION_MS,
    activeIndex,
    nextIndex,
    activePhase: PHASES[activeIndex],
    nextPhase: PHASES[nextIndex],
    phaseElapsedMs,
    phaseRemainingMs,
    remainingSec,
    lights,
  };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatClock(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function formatDate(date) {
  try {
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });
  } catch {
    return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
  }
}

/* Browser UI Controller */
if (typeof document !== "undefined") {
  const els = {
    modePill: document.getElementById("modePill"),
    modeLabel: document.getElementById("modeLabel"),
    clockReadout: document.getElementById("clockReadout"),
    dateReadout: document.getElementById("dateReadout"),
    hubCountdown: document.getElementById("hubCountdown"),

    heroPhaseNum: document.getElementById("heroPhaseNum"),
    heroStreet: document.getElementById("heroStreet"),
    heroArrow: document.getElementById("heroArrow"),
    heroDirText: document.getElementById("heroDirText"),
    heroCountdown: document.getElementById("heroCountdown"),
    heroProgressFill: document.getElementById("heroProgressFill"),
    heroNext: document.getElementById("heroNext"),

    cycleSecondTag: document.getElementById("cycleSecondTag"),
    timelinePlayhead: document.getElementById("timelinePlayhead"),

    previewTimeInput: document.getElementById("previewTimeInput"),
    btnAnchor: document.getElementById("btnAnchor"),
    btnStep: document.getElementById("btnStep"),
    btnLive: document.getElementById("btnLive"),

    pods: PHASES.map((_, i) => document.getElementById(`pod-${i}`)),
    podStatuses: PHASES.map((_, i) => document.getElementById(`pod-status-${i}`)),
    podBars: PHASES.map((_, i) => document.getElementById(`pod-bar-${i}`)),
    flows: PHASES.map((_, i) => document.getElementById(`flow-${i}`)),
    stopbars: PHASES.map((_, i) => document.getElementById(`stopbar-${i}`)),
    arcs: PHASES.map((_, i) => document.getElementById(`arc-${i}`)),
    conns: PHASES.map((_, i) => document.getElementById(`conn-${i}`)),
    rows: PHASES.map((_, i) => document.querySelector(`.signal-row[data-phase="${i}"]`)),
    rowPills: PHASES.map((_, i) => document.getElementById(`row-pill-${i}`)),
    rowMetas: PHASES.map((_, i) => document.getElementById(`row-meta-${i}`)),
    timelineSegs: PHASES.map((_, i) => document.querySelector(`.timeline-seg[data-phase="${i}"]`)),
  };

  let previewOffsetMs = null; // null => Live mode
  let lastActiveIndex = -1;
  let lastSecondKey = "";

  function getDisplayDate() {
    if (previewOffsetMs === null) {
      return new Date();
    }
    return new Date(Date.now() + previewOffsetMs);
  }

  function updateModeControls() {
    const isPreview = previewOffsetMs !== null;
    els.modePill.classList.toggle("preview", isPreview);
    els.modeLabel.textContent = isPreview ? "PREVIEW" : "LIVE";
    els.btnLive.disabled = !isPreview;
  }

  function render() {
    const now = getDisplayDate();
    const state = getCycleState(now);

    // Smooth 60fps progress bars & timeline playhead
    const remainingRatio = state.phaseRemainingMs / PHASE_DURATION_MS;
    els.heroProgressFill.style.transform = `scaleX(${remainingRatio.toFixed(4)})`;
    els.timelinePlayhead.style.left = `${(state.cycleProgress * 100).toFixed(3)}%`;

    for (let i = 0; i < PHASES.length; i++) {
      const light = state.lights[i];
      const barWidth = Math.max(0, Math.min(134, light.barFraction * 134));
      els.podBars[i].setAttribute("width", barWidth.toFixed(1));
    }

    // Update active phase classes only when phase changes
    if (state.activeIndex !== lastActiveIndex) {
      lastActiveIndex = state.activeIndex;

      for (let i = 0; i < PHASES.length; i++) {
        const isGreen = i === state.activeIndex;
        els.pods[i].classList.toggle("is-green", isGreen);
        els.flows[i].classList.toggle("is-green", isGreen);
        els.stopbars[i].classList.toggle("is-green", isGreen);
        els.arcs[i].classList.toggle("is-green", isGreen);
        els.conns[i].classList.toggle("is-green", isGreen);
        els.rows[i].classList.toggle("is-green", isGreen);
        els.timelineSegs[i].classList.toggle("is-green", isGreen);
        els.rowPills[i].textContent = isGreen ? "GREEN" : "RED";
      }

      els.heroPhaseNum.textContent = `Phase ${state.activeIndex + 1} of ${PHASES.length}`;
      els.heroStreet.textContent = state.activePhase.street;
      els.heroArrow.textContent = state.activePhase.arrow;
      els.heroDirText.textContent = state.activePhase.fullDir;
      els.heroNext.textContent = `${state.nextPhase.street} \u00B7 ${state.nextPhase.shortDir}`;
    }

    // Update second-precision text labels once per second tick
    const secondKey = `${Math.floor(now.getTime() / 1000)}-${state.activeIndex}-${state.remainingSec}`;
    if (secondKey !== lastSecondKey) {
      lastSecondKey = secondKey;

      els.clockReadout.textContent = formatClock(now);
      els.dateReadout.textContent = formatDate(now);
      els.hubCountdown.textContent = `${state.remainingSec}s`;
      els.heroCountdown.innerHTML = `${state.remainingSec}<span class="timer-unit">s</span>`;
      els.cycleSecondTag.textContent = `${Math.floor(state.cycleElapsedMs / 1000)}s / 80s`;

      for (let i = 0; i < PHASES.length; i++) {
        const light = state.lights[i];
        if (light.isGreen) {
          els.podStatuses[i].textContent = `GREEN \u00B7 ${light.remainingSec}s`;
          els.rowMetas[i].textContent = `${light.remainingSec}s left`;
        } else {
          els.podStatuses[i].textContent = `RED \u00B7 ${light.secUntilGreen}s`;
          els.rowMetas[i].textContent = `Green in ${light.secUntilGreen}s`;
        }
      }
    }

    requestAnimationFrame(render);
  }

  // Interactive time preview controls
  els.previewTimeInput.addEventListener("change", () => {
    const val = els.previewTimeInput.value;
    if (!val) return;
    const parts = val.split(":").map(Number);
    const hours = parts[0] || 0;
    const minutes = parts[1] || 0;
    const seconds = parts[2] || 0;

    const target = new Date(2026, 11, 17, hours, minutes, seconds, 0);
    previewOffsetMs = target.getTime() - Date.now();
    lastSecondKey = "";
    updateModeControls();
  });

  els.btnAnchor.addEventListener("click", () => {
    previewOffsetMs = ANCHOR_MS - Date.now();
    els.previewTimeInput.value = "11:51:00";
    lastSecondKey = "";
    updateModeControls();
  });

  els.btnStep.addEventListener("click", () => {
    const currentDisplayMs = getDisplayDate().getTime();
    const steppedMs = currentDisplayMs + PHASE_DURATION_MS;
    previewOffsetMs = steppedMs - Date.now();
    const steppedDate = new Date(steppedMs);
    els.previewTimeInput.value = formatClock(steppedDate);
    lastSecondKey = "";
    updateModeControls();
  });

  els.btnLive.addEventListener("click", () => {
    previewOffsetMs = null;
    els.previewTimeInput.value = "";
    lastSecondKey = "";
    updateModeControls();
  });

  // Start live render loop
  updateModeControls();
  requestAnimationFrame(render);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    PHASES,
    PHASE_DURATION_MS,
    CYCLE_DURATION_MS,
    ANCHOR_DATE,
    ANCHOR_PHASE_INDEX,
    getCycleState,
  };
}
