// popup.js — Tab Monitor Popup Logic

function formatTime(ts) {
  const d = new Date(ts);
  const now = Date.now();
  const diff = now - ts;
  if (diff < 60000) return "baru saja";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m lalu`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}j lalu`;
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

function truncateUrl(url, max = 45) {
  if (!url) return "—";
  try {
    const u = new URL(url);
    const short = u.hostname + (u.pathname !== "/" ? u.pathname : "");
    return short.length > max ? short.slice(0, max) + "…" : short;
  } catch {
    return url.length > max ? url.slice(0, max) + "…" : url;
  }
}

function getFaviconUrl(entry) {
  if (entry.favicon && entry.favicon.startsWith("http")) return entry.favicon;
  try {
    const host = new URL(entry.url).hostname;
    return `https://www.google.com/s2/favicons?sz=32&domain=${host}`;
  } catch {
    return null;
  }
}

function renderHistory(items) {
  const list = document.getElementById("historyList");
  if (!items || items.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">○</div>
        <div class="empty-text">Belum ada riwayat.<br/>Mulai berpindah tab untuk merekam.</div>
      </div>`;
    return;
  }

  list.innerHTML = items.map((item, i) => {
    const faviconSrc = getFaviconUrl(item);
    const faviconEl = faviconSrc
      ? `<img class="favicon" src="${faviconSrc}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="favicon-fallback" style="display:none">◈</div>`
      : `<div class="favicon-fallback">◈</div>`;

    return `
      <div class="history-item" data-url="${escapeHtml(item.url)}" data-index="${i}">
        ${faviconEl}
        <div class="item-info">
          <div class="item-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title || "Tanpa Judul")}</div>
          <div class="item-url" title="${escapeHtml(item.url)}">${escapeHtml(truncateUrl(item.url))}</div>
        </div>
        <div class="item-time">${formatTime(item.timestamp)}</div>
      </div>`;
  }).join("");

  // Click to copy URL
  list.querySelectorAll(".history-item").forEach(el => {
    el.addEventListener("click", () => {
      const url = el.dataset.url;
      copyToClipboard(url, el);
    });
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function copyToClipboard(text, feedbackEl) {
  navigator.clipboard.writeText(text).then(() => {
    if (feedbackEl) {
      const orig = feedbackEl.style.borderColor;
      feedbackEl.style.borderColor = "var(--green)";
      setTimeout(() => { feedbackEl.style.borderColor = orig; }, 1000);
    }
  }).catch(() => {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  });
}

// ─── INIT ────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  const copyBtn = document.getElementById("copyBtn");
  const clearBtn = document.getElementById("clearBtn");
  const exportBtn = document.getElementById("exportBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");

  // Load current tab
  chrome.runtime.sendMessage({ action: "getCurrentTab" }, (res) => {
    const tab = res?.tab;
    if (tab) {
      document.getElementById("currentTitle").textContent = tab.title || "Tanpa Judul";
      document.getElementById("currentUrl").textContent = tab.url || "—";
      document.getElementById("currentUrl").title = tab.url || "";
    }
  });

  // Load history & stats
  function loadData() {
    chrome.runtime.sendMessage({ action: "getHistory" }, (res) => {
      if (!res) return;
      const { tabHistory, sessionStats } = res;
      document.getElementById("statSwitches").textContent = sessionStats?.totalSwitches || 0;
      document.getElementById("statUnique").textContent = sessionStats?.uniqueUrlCount || 0;
      document.getElementById("statHistory").textContent = tabHistory?.length || 0;
      renderHistory(tabHistory || []);
    });
  }
  loadData();

  // Copy current URL
  copyBtn.addEventListener("click", () => {
    const url = document.getElementById("currentUrl").textContent;
    if (url && url !== "—") {
      navigator.clipboard.writeText(url).then(() => {
        copyBtn.textContent = "✓ COPIED";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "COPY";
          copyBtn.classList.remove("copied");
        }, 1500);
      }).catch(() => {
        const ta = document.createElement("textarea");
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        copyBtn.textContent = "✓ COPIED";
        setTimeout(() => { copyBtn.textContent = "COPY"; }, 1500);
      });
    }
  });

  // Clear history
  clearBtn.addEventListener("click", () => {
    if (confirm("Hapus semua riwayat tab?")) {
      chrome.runtime.sendMessage({ action: "clearHistory" }, () => loadData());
    }
  });

  // Export JSON
  exportBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "getHistory" }, (res) => {
      const data = JSON.stringify(res?.tabHistory || [], null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tab-history-${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  });

  // Export CSV
  exportCsvBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "getHistory" }, (res) => {
      const history = res?.tabHistory || [];
      const rows = [["No", "Judul", "URL", "Domain", "Waktu", "Tab ID"]];
      history.forEach((item, i) => {
        let domain = "—";
        try { domain = new URL(item.url).hostname; } catch {}
        rows.push([
          i + 1,
          `"${(item.title || "").replace(/"/g, '""')}"`,
          `"${item.url}"`,
          domain,
          new Date(item.timestamp).toLocaleString("id-ID"),
          item.tabId
        ]);
      });
      const csv = rows.map(r => r.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tab-history-${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  });
});
