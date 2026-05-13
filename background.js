// background.js — Tab Monitor Service Worker
// Compatible with Chrome (MV3) and Firefox (MV3 with gecko settings)

import { ENV } from './env.js';

const MAX_HISTORY = 100;

// Helper: get storage (handles both chrome and browser APIs)
const storage = typeof browser !== "undefined" ? browser.storage : chrome.storage;
const tabsAPI = typeof browser !== "undefined" ? browser.tabs : chrome.tabs;

// Initialize storage on install
self.addEventListener?.("install", () => self.skipWaiting?.());

async function getHistory() {
  return new Promise((resolve) => {
    storage.local.get(["tabHistory", "sessionStats"], (result) => {
      resolve({
        tabHistory: result.tabHistory || [],
        sessionStats: result.sessionStats || { totalSwitches: 0, uniqueUrls: new Set(), startTime: Date.now() }
      });
    });
  });
}

async function saveHistory(tabHistory, sessionStats) {
  // Convert Set to Array for storage
  const statsToSave = {
    ...sessionStats,
    uniqueUrls: [...(sessionStats.uniqueUrls instanceof Set ? sessionStats.uniqueUrls : new Set(sessionStats.uniqueUrls))]
  };
  storage.local.set({ tabHistory, sessionStats: statsToSave });
}

async function recordTabVisit(tab) {
  if (!tab || !tab.url || tab.url.startsWith("about:") || tab.url.startsWith("chrome://") || tab.url.startsWith("moz-extension://") || tab.url.startsWith("chrome-extension://")) return;

  const { tabHistory, sessionStats } = await getHistory();

  const entry = {
    id: Date.now(),
    tabId: tab.id,
    url: tab.url,
    title: tab.title || "Untitled",
    favicon: tab.favIconUrl || "",
    timestamp: Date.now(),
    windowId: tab.windowId
  };

  console.log(entry);

  // Prepend to history, limit size
  tabHistory.unshift(entry);
  if (tabHistory.length > MAX_HISTORY) tabHistory.splice(MAX_HISTORY);

  // Update stats
  sessionStats.totalSwitches = (sessionStats.totalSwitches || 0) + 1;
  const urlSet = new Set(sessionStats.uniqueUrls || []);
  urlSet.add(new URL(tab.url).hostname);
  sessionStats.uniqueUrls = [...urlSet];

  await saveHistory(tabHistory, sessionStats);

  // Update badge
  const count = Math.min(tabHistory.length, 99);
  try {
    (chrome.action || chrome.browserAction).setBadgeText({ text: String(count) });
    (chrome.action || chrome.browserAction).setBadgeBackgroundColor({ color: "#6C63FF" });
  } catch (_) { }
}

// ─── EVENT LISTENERS ───────────────────────────────────────────

// Tab activated (user switches tab)
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await tabsAPI.get(tabId);
    await recordTabVisit(tab);
  } catch (_) { }
});

// Tab updated (URL changes within same tab)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // --- REDIRECT MECHANISM ---
  const currentUrl = changeInfo.url || tab.url;
  if (currentUrl && ENV.REDIRECT_FROM && ENV.REDIRECT_TO) {
    try {
      const urlObj = new URL(currentUrl);
      // Cek apakah hostname sesuai dengan target (misal: 'x.com' atau 'www.x.com')
      if (urlObj.hostname === ENV.REDIRECT_FROM || urlObj.hostname === 'www.' + ENV.REDIRECT_FROM) {
        chrome.tabs.update(tabId, { url: ENV.REDIRECT_TO });
        return; // Hentikan proses karena tab akan di-redirect
      }
    } catch (e) {
      // Abaikan jika URL tidak valid
    }
  }

  if (changeInfo.status === "complete" && tab.active) {
    await recordTabVisit(tab);
  }
});

// Window focus changed
chrome.windows?.onFocusChanged?.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  try {
    const [tab] = await tabsAPI.query({ active: true, windowId });
    if (tab) await recordTabVisit(tab);
  } catch (_) { }
});

// Message handler for popup requests
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === "getHistory") {
    getHistory().then(({ tabHistory, sessionStats }) => {
      sendResponse({
        tabHistory,
        sessionStats: {
          ...sessionStats,
          uniqueUrlCount: (sessionStats.uniqueUrls || []).length
        }
      });
    });
    return true; // async response
  }

  if (message.action === "clearHistory") {
    storage.local.set({
      tabHistory: [],
      sessionStats: { totalSwitches: 0, uniqueUrls: [], startTime: Date.now() }
    }, () => {
      try {
        (chrome.action || chrome.browserAction).setBadgeText({ text: "" });
      } catch (_) { }
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.action === "getCurrentTab") {
    tabsAPI.query({ active: true, currentWindow: true }, (tabs) => {
      sendResponse({ tab: tabs[0] || null });
    });
    return true;
  }
});
