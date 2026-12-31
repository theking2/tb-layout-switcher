import {
  DEFAULT_SETTINGS,
  MAX_BREAKPOINT,
  MIN_BREAKPOINT,
  isValidBreakpoint,
  loadSettings,
} from "./settings.js";

const form = document.getElementById("options");
const breakpointInput = document.getElementById("breakpoint");
const narrowSelect = document.getElementById("layoutWhenNarrow");
const wideSelect = document.getElementById("layoutWhenWide");
const resetButton = document.getElementById("reset");
const status = document.getElementById("status");

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function fillForm(settings) {
  breakpointInput.value = String(settings.breakpoint);
  narrowSelect.value = settings.layoutWhenNarrow;
  wideSelect.value = settings.layoutWhenWide;
}

async function save(settings) {
  await messenger.storage.local.set(settings);
  fillForm(settings);
  showStatus("Saved.");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const breakpoint = Number(breakpointInput.value);
  if (!isValidBreakpoint(breakpoint)) {
    showStatus(
      `Breakpoint must be a whole number between ${MIN_BREAKPOINT} and ${MAX_BREAKPOINT}.`,
      true,
    );
    return;
  }
  void save({
    breakpoint,
    layoutWhenNarrow: narrowSelect.value,
    layoutWhenWide: wideSelect.value,
  });
});

resetButton.addEventListener("click", () => {
  void save({ ...DEFAULT_SETTINGS });
});

breakpointInput.min = String(MIN_BREAKPOINT);
breakpointInput.max = String(MAX_BREAKPOINT);
loadSettings().then(fillForm);
