# 🔷 Tab Monitor — Browser Extension

Extension untuk memonitor tab aktif dan merekam URL secara real-time.
Kompatibel dengan **Google Chrome** dan **Mozilla Firefox**.

---

## ✨ Fitur
- 🟢 **Monitor Tab Aktif** — Menampilkan judul & URL tab yang sedang aktif
- 📋 **Copy URL** — Satu klik untuk menyalin URL tab aktif
- 📜 **Riwayat Tab** — Merekam semua perpindahan tab (max 100 entri)
- 📊 **Statistik** — Total switch, domain unik, jumlah riwayat
- 💾 **Export JSON & CSV** — Unduh riwayat sebagai file

---

## 🚀 Instalasi

### Google Chrome
1. Buka `chrome://extensions/` di address bar
2. Aktifkan **Developer mode** (pojok kanan atas)
3. Klik **"Load unpacked"**
4. Pilih folder `tab-monitor-extension`
5. Extension siap digunakan ✅

### Mozilla Firefox
1. Buka `about:debugging` di address bar
2. Klik **"This Firefox"** di sidebar kiri
3. Klik **"Load Temporary Add-on..."**
4. Pilih file `manifest.json` di dalam folder extension
5. Extension aktif hingga Firefox ditutup ✅

> **Untuk Firefox permanent install:**
> Paket sebagai `.xpi` menggunakan `web-ext` tool:
> ```bash
> npm install -g web-ext
> web-ext build
> ```

---

## 📁 Struktur File

```
tab-monitor-extension/
├── manifest.json      # Konfigurasi extension (MV3)
├── background.js      # Service worker — monitor tab events
├── popup.html         # UI popup extension
├── popup.js           # Logic popup
└── icons/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

---

## 🔐 Permissions Yang Digunakan

| Permission | Kegunaan |
|------------|----------|
| `tabs` | Membaca info tab (URL, judul, favicon) |
| `activeTab` | Akses ke tab yang sedang aktif |
| `storage` | Menyimpan riwayat secara lokal |

---

## ⚠️ Catatan
- Riwayat tersimpan **lokal** di browser, tidak dikirim ke server manapun
- URL yang dimulai dengan `chrome://`, `about:`, atau `moz-extension://` tidak direkam
- Data hilang jika extension di-uninstall
