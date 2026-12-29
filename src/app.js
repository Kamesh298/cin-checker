// UI layer only: reads the input, calls the pure checker in cin.js,
// and renders the verdict. All rules live in cin.js so they can be tested.
import { checkCin } from "./cin.js";

const form = document.querySelector("#check-form");
const input = document.querySelector("#cin-input");
const result = document.querySelector("#result");
const charCount = document.querySelector("#char-count");

const VERDICT_ICON = {
  valid: "✓",
  invalid: "✕",
  llpin: "ℹ",
  "other-id": "ℹ",
  empty: "ℹ",
};

const SEG_STATUS = {
  ok: ["✓", "Looks right"],
  bad: ["✕", "Problem here"],
  warn: ["!", "Check this"],
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function render(r, { scroll = false } = {}) {
  result.replaceChildren();

  const verdict = el("div", `verdict verdict-${r.status}`);
  verdict.append(el("h2", null, `${VERDICT_ICON[r.status]} ${r.headline}`));
  verdict.append(el("p", null, r.summary));
  if (r.cleaned && r.status !== "empty") {
    const cleaned = el("p", "cleaned");
    cleaned.append(document.createTextNode("Checked as: "));
    cleaned.append(el("code", null, r.cleaned));
    verdict.append(cleaned);
  }
  if (r.notes.length > 0) {
    verdict.append(el("p", "notes", `We tidied your paste first: ${r.notes.join("; ")}.`));
  }
  result.append(verdict);

  if (r.problems.length > 0) {
    const list = el("ul", "problems");
    for (const problem of r.problems) {
      const item = el("li", problem.warning ? "warning" : null);
      item.append(el("strong", null, `${problem.warning ? "⚠" : "✕"} ${problem.title}`));
      item.append(el("span", null, problem.detail));
      list.append(item);
    }
    result.append(list);
  }

  if (r.segments.length > 0) {
    const grid = el("ul", "segments");
    for (const seg of r.segments) {
      const item = el("li", seg.status === "ok" ? null : seg.status);
      const top = el("div", "seg-top");
      top.append(el("span", "seg-label", seg.label));
      top.append(el("span", "seg-pos", seg.positions));
      item.append(top);
      item.append(el("div", "seg-value", seg.value));
      item.append(el("p", "seg-meaning", seg.meaning));
      const [icon, label] = SEG_STATUS[seg.status];
      item.append(el("p", `seg-status ${seg.status}`, `${icon} ${label}`));
      grid.append(item);
    }
    result.append(grid);

    const copyRow = el("div", "copy-row");
    const copyBtn = el("button", "copy-btn", "Copy this breakdown");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", async () => {
      const lines = [
        `${r.cleaned} — ${r.headline}`,
        ...r.segments.map((s) => `${s.label} (${s.value}): ${s.meaning}`),
      ];
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        copyBtn.textContent = "Copied ✓";
      } catch {
        copyBtn.textContent = "Copy didn't work — select the text manually";
      }
      setTimeout(() => { copyBtn.textContent = "Copy this breakdown"; }, 2500);
    });
    copyRow.append(copyBtn);
    result.append(copyRow);
  }

  // The verdict sits below the examples; on a phone it can land off-screen,
  // which looks like the button did nothing. Bring it into view on check.
  if (scroll) result.scrollIntoView({ behavior: "smooth", block: "start" });
}

// The six CIN blocks, in order, for the live strip under the input.
const BLOCKS = [[0, 1], [1, 6], [6, 8], [8, 12], [12, 15], [15, 21]];
const stripBlocks = document.querySelectorAll("#segment-strip .strip-block");

function updateCount() {
  const cleaned = input.value.replace(/\s+/g, "").toUpperCase();
  charCount.textContent = `${cleaned.length} / 21`;
  charCount.classList.toggle("full", cleaned.length === 21);
  stripBlocks.forEach((block, i) => {
    const [start, end] = BLOCKS[i];
    const part = cleaned.slice(start, end);
    block.querySelector(".strip-value").textContent = part;
    block.classList.toggle("filled", part.length > 0);
    block.classList.toggle("complete", part.length === end - start);
  });
}

function runCheck() {
  render(checkCin(input.value), { scroll: true });
}

// Button click and Enter-in-input both check. The button is type="button"
// with its own handler so checking never depends on form submission, which
// some embedded previews block.
document.querySelector("#check-btn").addEventListener("click", runCheck);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  runCheck();
});

input.addEventListener("input", () => {
  updateCount();
  // Auto-check the moment a complete CIN (or LLPIN) is present, so pasting
  // a full number gives the verdict without hunting for the button.
  const cleaned = input.value.replace(/\s+/g, "").toUpperCase();
  if (cleaned.length === 21 || /^[A-Z]{3}-?\d{4}$/.test(cleaned)) {
    render(checkCin(input.value));
  }
});

document.querySelector("#clear-btn").addEventListener("click", () => {
  input.value = "";
  updateCount();
  result.replaceChildren();
  input.focus();
});

for (const chip of document.querySelectorAll("[data-example]")) {
  chip.addEventListener("click", () => {
    input.value = chip.dataset.example;
    updateCount();
    render(checkCin(input.value), { scroll: true });
  });
}

// If someone arrives with ?cin=... in the link, check it straight away.
const fromUrl = new URLSearchParams(location.search).get("cin");
if (fromUrl) {
  input.value = fromUrl;
  updateCount();
  render(checkCin(fromUrl));
}

// Subtle 3D tilt on the checker card for mouse users. Skipped on touch
// devices and for people who prefer reduced motion.
const checkerCard = document.querySelector(".checker");
const finePointer = window.matchMedia("(pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (checkerCard && finePointer.matches && !reducedMotion.matches) {
  checkerCard.addEventListener("pointermove", (event) => {
    const rect = checkerCard.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    checkerCard.style.transform =
      `perspective(1400px) rotateY(${(x * 3.2).toFixed(2)}deg) rotateX(${(-y * 3.2).toFixed(2)}deg)`;
  });
  checkerCard.addEventListener("pointerleave", () => {
    checkerCard.style.transform = "";
  });
}

// Header / CTA anchor links: scroll in-page explicitly so they also work
// inside embedded previews where default anchor jumps can be blocked.
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", link.getAttribute("href"));
  });
}
