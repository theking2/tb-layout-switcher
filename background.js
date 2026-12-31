import {
  DEFAULT_SETTINGS,
  SETTINGS_KEYS,
  loadSettings,
  normalizeSettings,
} from "./settings.js";

const CHECK_ALARM = "layout-width-check";
const CHECK_PERIOD_MINUTES = 0.5;

let lastAppliedLayout = null;
let lastMeasuredWidth = null;
let autoLayoutEnabled = true;
let settings = { ...DEFAULT_SETTINGS };

const MENU_ITEM_ID = "toggle-auto-layout";
const OPTIONS_MENU_ITEM_ID = "open-auto-layout-options";

function menuTitle() {
  return autoLayoutEnabled
    ? "Auto Layout Switcher: On"
    : "Auto Layout Switcher: Off";
}

async function setAutoLayoutEnabled(enabled) {
  autoLayoutEnabled = enabled;
  await messenger.storage.local.set({ autoLayoutEnabled: enabled });
  await messenger.menus.update(MENU_ITEM_ID, { title: menuTitle() });
  messenger.menus.refresh();
}

function pickLayoutByWidth(width) {
  if (typeof width !== "number") {
    return null;
  }
  return width < settings.breakpoint
    ? settings.layoutWhenNarrow
    : settings.layoutWhenWide;
}

async function getTargetWindowState() {
  const allWindows = await messenger.windows.getAll({
    windowTypes: ["normal"],
  });

  const focusedNormal = allWindows.find((windowInfo) => windowInfo.focused);
  const candidate = focusedNormal ?? allWindows[0] ?? null;
  if (!candidate) {
    return null;
  }

  const activeMailTabs = await messenger.mailTabs.query({
    active: true,
    windowId: candidate.id,
  });
  const mailTabsInWindow = activeMailTabs.length > 0
    ? activeMailTabs
    : await messenger.mailTabs.query({ windowId: candidate.id });

  const targetMailTab = mailTabsInWindow[0] ?? null;
  const resolvedMailTabId = targetMailTab?.tabId ?? targetMailTab?.id ?? null;
  return {
    mailTabId: resolvedMailTabId,
    width: candidate.width ?? null,
  };
}

async function applyLayoutIfNeeded(reason) {
  if (!autoLayoutEnabled) {
    return;
  }

  const targetWindowState = await getTargetWindowState();
  const width = targetWindowState?.width ?? null;
  const mailTabId = targetWindowState?.mailTabId ?? null;

  if (width === null || mailTabId === null) {
    return;
  }

  const targetLayout = pickLayoutByWidth(width);
  if (!targetLayout) {
    return;
  }

  const widthChanged = width !== lastMeasuredWidth;
  const layoutChanged = targetLayout !== lastAppliedLayout;

  if (!widthChanged && !layoutChanged) {
    return;
  }

  try {
    await messenger.mailTabs.update(mailTabId, { layout: targetLayout });
  } catch (error) {
    console.debug("[auto-layout-switcher] could not apply layout", error);
    return;
  }

  lastMeasuredWidth = width;
  lastAppliedLayout = targetLayout;

  console.info(
    `[auto-layout-switcher] ${reason}: width=${width}, layout=${targetLayout}`,
  );
}

function schedulePeriodicCheck() {
  messenger.alarms.create(CHECK_ALARM, {
    periodInMinutes: CHECK_PERIOD_MINUTES,
  });
}

function registerMenu() {
  messenger.menus.create({
    id: MENU_ITEM_ID,
    title: menuTitle(),
    contexts: ["tools_menu"],
  });
  messenger.menus.create({
    id: OPTIONS_MENU_ITEM_ID,
    title: "Auto Layout Switcher: Settings…",
    contexts: ["tools_menu"],
  });

  messenger.menus.onClicked.addListener((info) => {
    if (info.menuItemId === MENU_ITEM_ID) {
      void setAutoLayoutEnabled(!autoLayoutEnabled);
    } else if (info.menuItemId === OPTIONS_MENU_ITEM_ID) {
      void messenger.runtime.openOptionsPage();
    }
  });
}

async function initialize() {
  const stored = await messenger.storage.local.get("autoLayoutEnabled");
  if (typeof stored.autoLayoutEnabled === "boolean") {
    autoLayoutEnabled = stored.autoLayoutEnabled;
  }
  settings = await loadSettings();
  registerMenu();
  schedulePeriodicCheck();
  await applyLayoutIfNeeded("startup");
}

messenger.windows.onCreated.addListener(() => {
  void applyLayoutIfNeeded("window-created");
});

messenger.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === messenger.windows.WINDOW_ID_NONE) {
    return;
  }
  void applyLayoutIfNeeded("focus-changed");
});

messenger.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== CHECK_ALARM) {
    return;
  }
  void applyLayoutIfNeeded("periodic-check");
});

messenger.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return;
  }
  if (!SETTINGS_KEYS.some((key) => key in changes)) {
    return;
  }
  const updated = { ...settings };
  for (const key of SETTINGS_KEYS) {
    if (key in changes) {
      updated[key] = changes[key].newValue;
    }
  }
  settings = normalizeSettings(updated);
  // Force a re-apply so the new settings take effect right away.
  lastAppliedLayout = null;
  lastMeasuredWidth = null;
  void applyLayoutIfNeeded("settings-changed");
});

void initialize();
