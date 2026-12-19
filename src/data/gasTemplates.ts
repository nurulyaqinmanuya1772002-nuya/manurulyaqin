import type { GasConfig } from '../types/portal';

function escapeJsString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCodeGs(config: GasConfig): string {
  const folderId = escapeJsString(config.folderId.trim() || 'MASUKKAN_FOLDER_ID_GOOGLE_DRIVE_ANDA');
  const namaSheet = escapeJsString(config.namaSheet.trim() || 'Data_Pendaftar');
  const passwordAdmin = escapeJsString(config.passwordAdmin || 'admin123');
  const namaPortal = escapeJsString(config.namaPortal.trim() || 'Portal Pengumpulan Berkas');
  const setPublicView = config.autoShareDrive ? 'true' : 'false';

  return `/**
 * =====================================================================
 * KONFIGURASI UTAMA APLIKASI (WAJIB DISESUAIKAN)
 * =====================================================================
 */
const CONFIG = {
  // ID Folder Google Drive tempat menyimpan seluruh file upload.
  // Ambil dari URL folder Drive: https://drive.google.com/drive/folders/INI_FOLDER_ID_NYA
  FOLDER_ID: '${folderId}',

  // Nama tab (sheet) di Google Sheets sebagai database.
  NAMA_SHEET: '${namaSheet}',

  // Password login untuk membuka Dashboard Admin.
  PASSWORD_ADMIN: '${passwordAdmin}',

  // Judul yang tampil di tab browser Web App.
  JUDUL_APP: '${namaPortal}',

  // true = otomatis mengatur izin file menjadi "Siapa saja yang memiliki link dapat melihat"
  // false = mengikuti izin akses folder induk di Google Drive
  AUTO_SHARE_PUBLIC_VIEW: ${setPublicView},

  // Batas ukuran maksimal per file (5 MB) dan format yang diizinkan
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_MIME_TYPES: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/pdf'
  ],

  // Masa aktif sesi login admin (dalam detik: 6 jam)
  ADMIN_SESSION_TTL: 21600
};

/**
 * Daftar header kolom database di Google Sheets (A - K)
 */
const SHEET_HEADERS = [
  'ID Pengajuan',
  'Timestamp',
  'Nama Lengkap',
  'NISN/NIK',
  'No WhatsApp',
  'Link Ijazah',
  'Link KK',
  'Link Akta',
  'Link Berkas Lain',
  'Status Verifikasi',
  'Catatan Admin'
];

/**
 * Entry point Web App Google Apps Script
 */
function doGet() {
  ensureSheetReady_();
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(CONFIG.JUDUL_APP)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Jalankan fungsi ini SEKALI dari editor Apps Script untuk:
 * 1. Meminta izin akses Google Sheets & Google Drive
 * 2. Membuat sheet dan header otomatis jika masih kosong
 * 3. Memastikan FOLDER_ID valid dan dapat diakses
 */
function setupAwal() {
  const sheet = ensureSheetReady_();
  const folder = getTargetFolder_();
  Logger.log('Setup berhasil!');
  Logger.log('Sheet aktif: ' + sheet.getName());
  Logger.log('Folder Drive: ' + folder.getName() + ' (' + folder.getId() + ')');
  return {
    success: true,
    sheetName: sheet.getName(),
    folderName: folder.getName()
  };
}

/**
 * Memastikan sheet tersedia dan header kolom sudah dibuat otomatis jika kosong
 */
function ensureSheetReady_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Script tidak terhubung ke Google Sheets. Buat script melalui menu Ekstensi > Apps Script dari dalam file Google Sheets Anda.');
  }

  let sheet = ss.getSheetByName(CONFIG.NAMA_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.NAMA_SHEET);
  }

  const lastRow = sheet.getLastRow();
  const firstRowValue = lastRow > 0 ? String(sheet.getRange(1, 1).getValue()).trim() : '';

  if (lastRow === 0 || firstRowValue === '') {
    const headerRange = sheet.getRange(1, 1, 1, SHEET_HEADERS.length);
    headerRange.setValues([SHEET_HEADERS]);
    headerRange.setFontWeight('bold');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setBackground('#0F4C5C');
    headerRange.setVerticalAlignment('middle');
    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);

    // Atur lebar kolom agar rapi saat dibuka di Google Sheets
    const widths = [170, 145, 220, 160, 150, 140, 140, 140, 140, 140, 260];
    widths.forEach(function (w, idx) {
      sheet.setColumnWidth(idx + 1, w);
    });

    // Format kolom NISN/NIK (D) & No WhatsApp (E) sebagai teks agar angka 0 di depan tidak hilang
    sheet.getRange('D:E').setNumberFormat('@');
  }

  return sheet;
}

/**
 * Mengambil referensi folder Google Drive tujuan
 */
function getTargetFolder_() {
  if (!CONFIG.FOLDER_ID || CONFIG.FOLDER_ID.indexOf('MASUKKAN_FOLDER_ID') !== -1) {
    throw new Error('FOLDER_ID belum dikonfigurasi pada bagian atas file Code.gs.');
  }
  try {
    return DriveApp.getFolderById(CONFIG.FOLDER_ID);
  } catch (err) {
    throw new Error('Folder Google Drive tidak ditemukan atau tidak memiliki izin akses. Periksa kembali FOLDER_ID: ' + CONFIG.FOLDER_ID);
  }
}

/**
 * Membersihkan teks agar aman dijadikan nama file
 */
function sanitizeFilePart_(text) {
  return String(text || '')
    .trim()
    .replace(/[^a-zA-Z0-9\\s_-]/g, '')
    .replace(/\\s+/g, '_')
    .slice(0, 60);
}

/**
 * Mendapatkan ekstensi file dari nama asli atau MIME type
 */
function getFileExtension_(originalName, mimeType) {
  const nameStr = String(originalName || '');
  const dotIdx = nameStr.lastIndexOf('.');
  if (dotIdx !== -1 && dotIdx < nameStr.length - 1) {
    const ext = nameStr.substring(dotIdx + 1).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ext) return ext;
  }
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'image/png') return 'png';
  return 'jpg';
}

/**
 * Mengonversi file Base64 dari browser ke Blob lalu menyimpan ke Google Drive
 * Format nama file: [NISN/NIK]_[JenisBerkas]_[Nama].[ext]
 */
function saveFileFromBase64_(folder, filePayload, nisn, jenisBerkas, namaLengkap) {
  if (!filePayload || !filePayload.data) {
    return '';
  }

  const mimeType = String(filePayload.mimeType || '').toLowerCase().trim();
  if (CONFIG.ALLOWED_MIME_TYPES.indexOf(mimeType) === -1) {
    throw new Error('Format file ' + jenisBerkas + ' tidak didukung. Gunakan JPG, PNG, atau PDF.');
  }

  // Hapus prefix "data:...;base64," jika masih menempel
  let base64Str = String(filePayload.data);
  const commaIdx = base64Str.indexOf(',');
  if (commaIdx !== -1) {
    base64Str = base64Str.substring(commaIdx + 1);
  }

  const bytes = Utilities.base64Decode(base64Str);
  if (!bytes || bytes.length === 0) {
    throw new Error('Isi file ' + jenisBerkas + ' kosong atau gagal dibaca.');
  }

  if (bytes.length > CONFIG.MAX_FILE_SIZE_BYTES) {
    throw new Error('Ukuran file ' + jenisBerkas + ' melebihi batas maksimal 5 MB.');
  }

  const ext = getFileExtension_(filePayload.name, mimeType);
  const cleanNisn = sanitizeFilePart_(nisn) || 'TANPA_ID';
  const cleanJenis = sanitizeFilePart_(jenisBerkas);
  const cleanNama = sanitizeFilePart_(namaLengkap) || 'PENDAFTAR';
  const finalName = cleanNisn + '_' + cleanJenis + '_' + cleanNama + '.' + ext;

  const blob = Utilities.newBlob(bytes, mimeType, finalName);
  const driveFile = folder.createFile(blob);

  if (CONFIG.AUTO_SHARE_PUBLIC_VIEW) {
    try {
      driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      // Tetap lanjutkan jika kebijakan domain Google Workspace membatasi sharing publik
      Logger.log('Peringatan izin sharing untuk ' + finalName + ': ' + shareErr.message);
    }
  }

  return driveFile.getUrl();
}

/**
 * Membuat ID Pengajuan berurutan harian: REG-YYYYMMDD-001
 */
function generateIdPengajuan_(sheet) {
  const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
  const datePart = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
  const prefix = 'REG-' + datePart + '-';
  const lastRow = sheet.getLastRow();
  let maxSeq = 0;

  if (lastRow > 1) {
    const idValues = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (let i = 0; i < idValues.length; i++) {
      const id = String(idValues[i][0] || '').trim();
      if (id.indexOf(prefix) === 0) {
        const seq = parseInt(id.substring(prefix.length), 10);
        if (!isNaN(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return prefix + nextSeq;
}

/**
 * Menerima submit form upload berkas dari sisi client (Tab 1)
 */
function submitBerkas(payload) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);

    if (!payload) {
      return { success: false, message: 'Data formulir tidak diterima.' };
    }

    const namaLengkap = String(payload.namaLengkap || '').trim();
    const nisn = String(payload.nisn || '').trim();
    const noWa = String(payload.noWa || '').trim();
    const files = payload.files || {};

    if (!namaLengkap || !nisn || !noWa) {
      return {
        success: false,
        message: 'Nama Lengkap, NISN/NIK, dan Nomor WhatsApp wajib diisi.'
      };
    }

    if (!files.ijazah || !files.ijazah.data) {
      return { success: false, message: 'File Ijazah wajib diunggah.' };
    }
    if (!files.kk || !files.kk.data) {
      return { success: false, message: 'File Kartu Keluarga (KK) wajib diunggah.' };
    }
    if (!files.akta || !files.akta.data) {
      return { success: false, message: 'File Akta Kelahiran wajib diunggah.' };
    }

    const sheet = ensureSheetReady_();
    const folder = getTargetFolder_();

    // Simpan setiap file ke Google Drive
    const linkIjazah = saveFileFromBase64_(folder, files.ijazah, nisn, 'Ijazah', namaLengkap);
    const linkKK = saveFileFromBase64_(folder, files.kk, nisn, 'KK', namaLengkap);
    const linkAkta = saveFileFromBase64_(folder, files.akta, nisn, 'Akta_Kelahiran', namaLengkap);
    const linkLain = files.lain && files.lain.data
      ? saveFileFromBase64_(folder, files.lain, nisn, 'Berkas_Lain', namaLengkap)
      : '';

    const idPengajuan = generateIdPengajuan_(sheet);
    const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
    const timestamp = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss');

    const newRowIndex = sheet.getLastRow() + 1;
    // Pastikan sel NISN/NIK dan No WA berformat teks agar nol di depan terjaga
    sheet.getRange(newRowIndex, 4, 1, 2).setNumberFormat('@');

    sheet.getRange(newRowIndex, 1, 1, SHEET_HEADERS.length).setValues([[
      idPengajuan,
      timestamp,
      namaLengkap,
      nisn,
      noWa,
      linkIjazah,
      linkKK,
      linkAkta,
      linkLain,
      'Menunggu',
      ''
    ]]);

    return {
      success: true,
      idPengajuan: idPengajuan,
      timestamp: timestamp,
      namaLengkap: namaLengkap,
      message: 'Berkas berhasil diunggah dan tersimpan di sistem.'
    };
  } catch (err) {
    return {
      success: false,
      message: err && err.message ? err.message : 'Terjadi kesalahan saat menyimpan berkas.'
    };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * Pencarian status verifikasi berkas berdasarkan NISN/NIK atau ID Pengajuan (Tab 2)
 */
function cekStatus(query) {
  try {
    const keyword = String(query || '').trim().toUpperCase();
    if (!keyword) {
      return {
        success: false,
        message: 'Masukkan NISN/NIK atau ID Pengajuan terlebih dahulu.'
      };
    }

    const sheet = ensureSheetReady_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return {
        success: true,
        results: [],
        message: 'Belum ada data pengajuan yang tersimpan.'
      };
    }

    const values = sheet.getRange(2, 1, lastRow - 1, SHEET_HEADERS.length).getDisplayValues();
    const matches = [];

    for (let i = values.length - 1; i >= 0; i--) {
      const row = values[i];
      const idPengajuan = String(row[0] || '').trim();
      const nisn = String(row[3] || '').trim().replace(/^'/, '');

      if (idPengajuan.toUpperCase() === keyword || nisn.toUpperCase() === keyword) {
        matches.push({
          idPengajuan: idPengajuan,
          timestamp: String(row[1] || ''),
          namaLengkap: String(row[2] || ''),
          nisn: nisn,
          linkIjazah: String(row[5] || ''),
          linkKK: String(row[6] || ''),
          linkAkta: String(row[7] || ''),
          linkLain: String(row[8] || ''),
          status: String(row[9] || 'Menunggu'),
          catatanAdmin: String(row[10] || '')
        });
      }
    }

    return {
      success: true,
      results: matches
    };
  } catch (err) {
    return {
      success: false,
      message: err && err.message ? err.message : 'Gagal mengambil status pengajuan.'
    };
  }
}

/**
 * Autentikasi Admin menggunakan PASSWORD_ADMIN dan pembuatan token sesi
 */
function adminLogin(password) {
  const input = String(password || '');
  if (!input || input !== String(CONFIG.PASSWORD_ADMIN)) {
    return {
      success: false,
      message: 'Password admin salah. Silakan coba lagi.'
    };
  }

  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('ADMIN_TOKEN_' + token, '1', CONFIG.ADMIN_SESSION_TTL);

  return {
    success: true,
    token: token
  };
}

/**
 * Menghapus token sesi admin saat logout
 */
function adminLogout(token) {
  if (token) {
    CacheService.getScriptCache().remove('ADMIN_TOKEN_' + String(token));
  }
  return { success: true };
}

/**
 * Validasi token sesi admin di sisi server
 */
function isAdminTokenValid_(token) {
  if (!token) return false;
  return CacheService.getScriptCache().get('ADMIN_TOKEN_' + String(token)) === '1';
}

/**
 * Mengambil seluruh data pendaftar untuk Dashboard Admin
 */
function getAdminData(token) {
  if (!isAdminTokenValid_(token)) {
    return {
      success: false,
      unauthorized: true,
      message: 'Sesi admin telah berakhir. Silakan login kembali.'
    };
  }

  try {
    const sheet = ensureSheetReady_();
    const lastRow = sheet.getLastRow();
    const rows = [];
    const stats = { total: 0, menunggu: 0, disetujui: 0, ditolak: 0 };

    if (lastRow > 1) {
      const values = sheet.getRange(2, 1, lastRow - 1, SHEET_HEADERS.length).getDisplayValues();
      for (let i = values.length - 1; i >= 0; i--) {
        const r = values[i];
        const idPengajuan = String(r[0] || '').trim();
        if (!idPengajuan) continue;

        const status = String(r[9] || 'Menunggu').trim() || 'Menunggu';
        stats.total += 1;
        if (status === 'Disetujui') stats.disetujui += 1;
        else if (status === 'Ditolak') stats.ditolak += 1;
        else stats.menunggu += 1;

        rows.push({
          idPengajuan: idPengajuan,
          timestamp: String(r[1] || ''),
          namaLengkap: String(r[2] || ''),
          nisn: String(r[3] || '').replace(/^'/, ''),
          noWa: String(r[4] || '').replace(/^'/, ''),
          linkIjazah: String(r[5] || ''),
          linkKK: String(r[6] || ''),
          linkAkta: String(r[7] || ''),
          linkLain: String(r[8] || ''),
          status: status,
          catatanAdmin: String(r[10] || '')
        });
      }
    }

    return {
      success: true,
      rows: rows,
      stats: stats
    };
  } catch (err) {
    return {
      success: false,
      message: err && err.message ? err.message : 'Gagal memuat data pendaftar.'
    };
  }
}

/**
 * Mengubah Status Verifikasi & Catatan Admin pada baris ID Pengajuan tertentu
 */
function updateStatus(token, idPengajuan, newStatus, catatanAdmin) {
  if (!isAdminTokenValid_(token)) {
    return {
      success: false,
      unauthorized: true,
      message: 'Sesi admin telah berakhir. Silakan login kembali.'
    };
  }

  const allowedStatuses = ['Menunggu', 'Disetujui', 'Ditolak'];
  const statusStr = String(newStatus || '').trim();
  const noteStr = String(catatanAdmin || '').trim();
  const targetId = String(idPengajuan || '').trim();

  if (allowedStatuses.indexOf(statusStr) === -1) {
    return { success: false, message: 'Status verifikasi tidak valid.' };
  }
  if (statusStr === 'Ditolak' && !noteStr) {
    return { success: false, message: 'Harap isi alasan penolakan pada kolom Catatan Admin.' };
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const sheet = ensureSheetReady_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return { success: false, message: 'Data pengajuan tidak ditemukan.' };
    }

    const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    let foundRow = -1;
    for (let i = 0; i < idColumn.length; i++) {
      if (String(idColumn[i][0] || '').trim() === targetId) {
        foundRow = i + 2;
        break;
      }
    }

    if (foundRow === -1) {
      return { success: false, message: 'ID Pengajuan ' + targetId + ' tidak ditemukan di sheet.' };
    }

    sheet.getRange(foundRow, 10, 1, 2).setValues([[statusStr, noteStr]]);

    return {
      success: true,
      idPengajuan: targetId,
      status: statusStr,
      catatanAdmin: noteStr
    };
  } catch (err) {
    return {
      success: false,
      message: err && err.message ? err.message : 'Gagal memperbarui status pengajuan.'
    };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}
`;
}

export function buildIndexHtml(config: GasConfig): string {
  const safePortal = escapeHtml(config.namaPortal.trim() || 'Portal Pengumpulan Berkas');
  const safeInstansi = escapeHtml(config.namaInstansi.trim() || 'Panitia Pendaftaran & Administrasi');
  const showWa = config.includeWhatsappButton ? 'true' : 'false';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safePortal}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background-color: #f6f7f9;
      color: #0f172a;
    }
    .font-mono {
      font-family: 'IBM Plex Mono', ui-monospace, monospace;
    }
    .tabular-nums {
      font-variant-numeric: tabular-nums;
    }
    .hidden-tab {
      display: none !important;
    }
  </style>
</head>
<body class="min-h-screen flex flex-col">

  <!-- Header Navigasi -->
  <header class="bg-white border-b border-slate-200 sticky top-0 z-30">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <div class="min-w-0">
        <span class="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">${safePortal}</span>
      </div>

      <nav class="flex items-center gap-1 sm:gap-5 text-sm font-medium">
        <button type="button" onclick="switchTab('upload')" id="nav-upload"
          class="whitespace-nowrap px-2 py-2 border-b-2 border-[#0F4C5C] text-[#0F4C5C] transition-colors">
          Upload Berkas
        </button>
        <button type="button" onclick="switchTab('status')" id="nav-status"
          class="whitespace-nowrap px-2 py-2 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors">
          Cek Status
        </button>
      </nav>

      <button type="button" onclick="switchTab('admin')" id="nav-admin"
        class="whitespace-nowrap shrink-0 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors">
        Login Admin
      </button>
    </div>
  </header>

  <!-- Konten Utama -->
  <main class="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">

    <!-- Notifikasi Toast Global -->
    <div id="toast" class="hidden fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm font-medium shadow-lg"></div>

    <!-- ================= TAB 1: FORM UPLOAD BERKAS ================= -->
    <section id="tab-upload">
      <div class="max-w-3xl mx-auto">
        <div class="mb-6">
          <p class="text-xs font-medium text-slate-500 mb-1">${safeInstansi}</p>
          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Pengumpulan Berkas Pendaftaran
          </h1>
          <p class="mt-2 text-sm text-slate-600">
            Lengkapi biodata dan unggah hasil scan atau foto dokumen dalam format JPG, PNG, atau PDF dengan ukuran maksimal 5 MB per file.
          </p>
        </div>

        <!-- Kartu Sukses Setelah Upload -->
        <div id="upload-success-box" class="hidden mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-6">
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
            </div>
            <div class="flex-1 min-w-0">
              <h2 class="text-base font-bold text-emerald-950">Berkas Berhasil Diunggah</h2>
              <p class="mt-1 text-sm text-emerald-800">
                Simpan ID Pengajuan berikut untuk memeriksa status verifikasi berkas Anda secara berkala.
              </p>
              <div class="mt-4 flex flex-wrap items-center gap-3">
                <div class="px-4 py-2.5 bg-white border border-emerald-300 rounded-lg font-mono text-lg font-semibold text-slate-900 tabular-nums" id="success-id-text"></div>
                <button type="button" onclick="copySuccessId()"
                  class="px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors">
                  Salin ID
                </button>
                <button type="button" onclick="goCheckStatusFromSuccess()"
                  class="px-4 py-2.5 text-sm font-semibold rounded-lg border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100 transition-colors">
                  Cek Status Sekarang
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Error Box -->
        <div id="upload-error-box" class="hidden mb-6 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800 font-medium"></div>

        <!-- Form Utama -->
        <form id="upload-form" onsubmit="handleSubmitForm(event)" class="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">

          <!-- Bagian 1: Identitas -->
          <div class="p-6 space-y-5">
            <div>
              <h2 class="text-base font-semibold text-slate-900">1. Data Pendaftar</h2>
              <p class="text-xs text-slate-500 mt-0.5">Pastikan nama dan nomor identitas sesuai dengan dokumen resmi.</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label for="namaLengkap" class="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Lengkap <span class="text-red-600">*</span>
                </label>
                <input type="text" id="namaLengkap" required placeholder="Contoh: Aulia Rahman Pratama"
                  class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]" />
              </div>

              <div>
                <label for="nisn" class="block text-sm font-medium text-slate-700 mb-1.5">
                  NISN / NIK <span class="text-red-600">*</span>
                </label>
                <input type="text" id="nisn" required inputmode="numeric" placeholder="Contoh: 0084129901"
                  class="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]" />
              </div>

              <div>
                <label for="noWa" class="block text-sm font-medium text-slate-700 mb-1.5">
                  Nomor WhatsApp Aktif <span class="text-red-600">*</span>
                </label>
                <input type="tel" id="noWa" required placeholder="Contoh: 081234567890"
                  class="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]" />
              </div>
            </div>
          </div>

          <!-- Bagian 2: Dokumen Upload -->
          <div class="p-6 space-y-5">
            <div>
              <h2 class="text-base font-semibold text-slate-900">2. Unggah Dokumen</h2>
              <p class="text-xs text-slate-500 mt-0.5">Format diterima: JPG, PNG, atau PDF · Maksimal 5 MB per file.</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Ijazah -->
              <div class="border border-dashed border-slate-300 rounded-lg p-4 hover:border-[#0F4C5C] transition-colors bg-slate-50/60">
                <label for="file-ijazah" class="block text-sm font-semibold text-slate-800 mb-1">
                  Ijazah / SKL <span class="text-red-600">*</span>
                </label>
                <input type="file" id="file-ijazah" required accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onchange="handleFileSelect(this, 'ijazah')"
                  class="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:bg-slate-100 cursor-pointer" />
                <p id="meta-ijazah" class="mt-2 text-xs text-slate-500">Belum ada file dipilih</p>
              </div>

              <!-- KK -->
              <div class="border border-dashed border-slate-300 rounded-lg p-4 hover:border-[#0F4C5C] transition-colors bg-slate-50/60">
                <label for="file-kk" class="block text-sm font-semibold text-slate-800 mb-1">
                  Kartu Keluarga (KK) <span class="text-red-600">*</span>
                </label>
                <input type="file" id="file-kk" required accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onchange="handleFileSelect(this, 'kk')"
                  class="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:bg-slate-100 cursor-pointer" />
                <p id="meta-kk" class="mt-2 text-xs text-slate-500">Belum ada file dipilih</p>
              </div>

              <!-- Akta Kelahiran -->
              <div class="border border-dashed border-slate-300 rounded-lg p-4 hover:border-[#0F4C5C] transition-colors bg-slate-50/60">
                <label for="file-akta" class="block text-sm font-semibold text-slate-800 mb-1">
                  Akta Kelahiran <span class="text-red-600">*</span>
                </label>
                <input type="file" id="file-akta" required accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onchange="handleFileSelect(this, 'akta')"
                  class="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:bg-slate-100 cursor-pointer" />
                <p id="meta-akta" class="mt-2 text-xs text-slate-500">Belum ada file dipilih</p>
              </div>

              <!-- Berkas Lain -->
              <div class="border border-dashed border-slate-300 rounded-lg p-4 hover:border-[#0F4C5C] transition-colors bg-slate-50/60">
                <label for="file-lain" class="block text-sm font-semibold text-slate-800 mb-1">
                  Berkas Pendukung Lainnya <span class="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input type="file" id="file-lain" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onchange="handleFileSelect(this, 'lain')"
                  class="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:bg-slate-100 cursor-pointer" />
                <p id="meta-lain" class="mt-2 text-xs text-slate-500">Opsional (misal: piagam, KIP, surat domisili)</p>
              </div>
            </div>
          </div>

          <!-- Tombol Kirim -->
          <div class="px-6 py-4 bg-slate-50/70 rounded-b-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p class="text-xs text-slate-500">
              File akan otomatis dinamai dengan format <span class="font-mono">[NISN/NIK]_[JenisBerkas]_[Nama]</span>.
            </p>
            <button type="submit" id="btn-submit"
              class="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap">
              <svg id="submit-spinner" class="hidden w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              <span id="submit-label">Kirim Berkas</span>
            </button>
          </div>
        </form>
      </div>
    </section>

    <!-- ================= TAB 2: CEK STATUS VERIFIKASI ================= -->
    <section id="tab-status" class="hidden-tab">
      <div class="max-w-3xl mx-auto">
        <div class="mb-6">
          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Cek Status Verifikasi
          </h1>
          <p class="mt-2 text-sm text-slate-600">
            Masukkan ID Pengajuan (contoh: <span class="font-mono">REG-20261219-001</span>) atau NISN/NIK untuk melihat hasil pemeriksaan berkas.
          </p>
        </div>

        <form onsubmit="handleCheckStatus(event)" class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3">
          <input type="text" id="status-query" required placeholder="Masukkan ID Pengajuan atau NISN/NIK..."
            class="flex-1 px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]" />
          <button type="submit" id="btn-check-status"
            class="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap">
            <svg id="status-spinner" class="hidden w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            <span>Cari Status</span>
          </button>
        </form>

        <div id="status-result-area" class="mt-6 space-y-4"></div>
      </div>
    </section>

    <!-- ================= TAB 3: DASHBOARD ADMIN ================= -->
    <section id="tab-admin" class="hidden-tab">

      <!-- Layar Login Admin -->
      <div id="admin-login-view" class="max-w-md mx-auto py-8">
        <div class="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h1 class="text-xl font-bold text-slate-900">Masuk Dashboard Admin</h1>
          <p class="mt-1.5 text-sm text-slate-600">
            Masukkan password admin untuk memeriksa, menyetujui, atau menolak berkas pendaftar.
          </p>

          <div id="admin-login-error" class="hidden mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"></div>

          <form onsubmit="handleAdminLogin(event)" class="mt-5 space-y-4">
            <div>
              <label for="admin-password" class="block text-sm font-medium text-slate-700 mb-1.5">Password Admin</label>
              <input type="password" id="admin-password" required placeholder="Masukkan password..."
                class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]" />
            </div>
            <button type="submit" id="btn-admin-login"
              class="w-full py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors">
              Masuk
            </button>
          </form>
        </div>
      </div>

      <!-- Panel Data Admin -->
      <div id="admin-dashboard-view" class="hidden space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900">Dashboard Verifikasi Berkas</h1>
            <p class="text-sm text-slate-600 mt-1">Data tersinkron langsung dengan Google Sheets dan file Google Drive.</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="loadAdminData()"
              class="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap">
              Muat Ulang
            </button>
            <button type="button" onclick="handleAdminLogout()"
              class="px-3.5 py-2 text-xs font-semibold border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap">
              Keluar
            </button>
          </div>
        </div>

        <!-- Ringkasan Angka -->
        <div class="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div class="p-4">
            <p class="text-xs font-medium text-slate-500">Total Pengajuan</p>
            <p id="stat-total" class="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">0</p>
          </div>
          <div class="p-4">
            <p class="text-xs font-medium text-amber-700">Menunggu</p>
            <p id="stat-menunggu" class="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-700">0</p>
          </div>
          <div class="p-4">
            <p class="text-xs font-medium text-emerald-700">Disetujui</p>
            <p id="stat-disetujui" class="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">0</p>
          </div>
          <div class="p-4">
            <p class="text-xs font-medium text-red-700">Ditolak</p>
            <p id="stat-ditolak" class="mt-1 text-2xl font-bold font-mono tabular-nums text-red-700">0</p>
          </div>
        </div>

        <!-- Filter & Pencarian -->
        <div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status">
            <button type="button" onclick="setAdminFilter('Semua')" id="filter-Semua"
              class="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0F4C5C] text-white transition-colors">Semua</button>
            <button type="button" onclick="setAdminFilter('Menunggu')" id="filter-Menunggu"
              class="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">Menunggu</button>
            <button type="button" onclick="setAdminFilter('Disetujui')" id="filter-Disetujui"
              class="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">Disetujui</button>
            <button type="button" onclick="setAdminFilter('Ditolak')" id="filter-Ditolak"
              class="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">Ditolak</button>
          </div>

          <input type="search" id="admin-search" oninput="renderAdminTable()"
            placeholder="Cari nama, NISN/NIK, atau ID..."
            class="w-full md:w-72 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]" />
        </div>

        <!-- Tabel Data Pendaftar -->
        <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-50 border-b border-slate-200">
                <tr class="text-xs font-semibold text-slate-600">
                  <th class="py-3 px-4 whitespace-nowrap">ID Pengajuan</th>
                  <th class="py-3 px-4 whitespace-nowrap">Pendaftar</th>
                  <th class="py-3 px-4 whitespace-nowrap">Berkas (Drive)</th>
                  <th class="py-3 px-4 whitespace-nowrap">Status & Catatan</th>
                  <th class="py-3 px-4 text-right whitespace-nowrap">Aksi Verifikasi</th>
                </tr>
              </thead>
              <tbody id="admin-table-body" class="divide-y divide-slate-200 text-sm"></tbody>
            </table>
          </div>
          <div id="admin-empty-state" class="hidden py-12 px-4 text-center text-sm text-slate-500">
            Tidak ada data pengajuan yang cocok dengan filter saat ini.
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- Modal Alasan Penolakan -->
  <div id="reject-modal" class="hidden fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
    <div class="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
      <h2 class="text-lg font-bold text-slate-900">Tolak Berkas Pengajuan</h2>
      <p class="mt-1 text-sm text-slate-600">
        Berikan alasan yang jelas agar pendaftar dapat memperbaiki berkasnya.
      </p>
      <p id="reject-modal-meta" class="mt-2 text-xs font-mono text-slate-500"></p>

      <div class="mt-4">
        <label for="reject-reason" class="block text-sm font-medium text-slate-700 mb-1.5">
          Catatan Admin / Alasan Penolakan <span class="text-red-600">*</span>
        </label>
        <textarea id="reject-reason" rows="3" placeholder="Contoh: Scan KK buram dan bagian nomor KK terpotong. Mohon unggah ulang."
          class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"></textarea>
        <p id="reject-error" class="hidden mt-1.5 text-xs font-medium text-red-700"></p>
      </div>

      <div class="mt-5 flex items-center justify-end gap-2">
        <button type="button" onclick="closeRejectModal()"
          class="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50">
          Batal
        </button>
        <button type="button" onclick="confirmReject()" id="btn-confirm-reject"
          class="px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700">
          Konfirmasi Tolak
        </button>
      </div>
    </div>
  </div>

  <!-- Footer -->
  <footer class="border-t border-slate-200 bg-white mt-auto">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
      <span>${safeInstansi}</span>
      <span>Powered by Google Apps Script · Google Sheets &amp; Google Drive</span>
    </div>
  </footer>

  <script>
    const SHOW_WA_BUTTON = ${showWa};
    const MAX_BYTES = 5 * 1024 * 1024;
    const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

    let fileBuffers = { ijazah: null, kk: null, akta: null, lain: null };
    let lastSuccessId = '';
    let adminToken = sessionStorage.getItem('gas_admin_token') || '';
    let adminRows = [];
    let lastFilteredRows = [];
    let currentFilter = 'Semua';
    let rejectingId = '';

    function esc(value) {
      return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function showToast(message, type) {
      const el = document.getElementById('toast');
      el.textContent = message;
      el.className = 'fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ' +
        (type === 'error'
          ? 'bg-red-50 border-red-200 text-red-900'
          : type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-slate-900 border-slate-800 text-white');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(function () {
        el.classList.add('hidden');
      }, 4000);
    }

    function switchTab(tab) {
      ['upload', 'status', 'admin'].forEach(function (t) {
        document.getElementById('tab-' + t).classList.toggle('hidden-tab', t !== tab);
      });

      const navUpload = document.getElementById('nav-upload');
      const navStatus = document.getElementById('nav-status');

      if (tab === 'upload') {
        navUpload.className = 'whitespace-nowrap px-2 py-2 border-b-2 border-[#0F4C5C] text-[#0F4C5C] transition-colors';
        navStatus.className = 'whitespace-nowrap px-2 py-2 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors';
      } else if (tab === 'status') {
        navUpload.className = 'whitespace-nowrap px-2 py-2 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors';
        navStatus.className = 'whitespace-nowrap px-2 py-2 border-b-2 border-[#0F4C5C] text-[#0F4C5C] transition-colors';
      } else {
        navUpload.className = 'whitespace-nowrap px-2 py-2 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors';
        navStatus.className = 'whitespace-nowrap px-2 py-2 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors';
        if (adminToken) {
          showAdminDashboard();
        } else {
          showAdminLogin();
        }
      }
    }

    function formatSize(bytes) {
      if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function handleFileSelect(input, key) {
      const metaEl = document.getElementById('meta-' + key);
      fileBuffers[key] = null;

      if (!input.files || !input.files[0]) {
        metaEl.textContent = key === 'lain' ? 'Opsional (misal: piagam, KIP, surat domisili)' : 'Belum ada file dipilih';
        metaEl.className = 'mt-2 text-xs text-slate-500';
        return;
      }

      const file = input.files[0];
      if (ALLOWED_TYPES.indexOf(file.type) === -1) {
        input.value = '';
        metaEl.textContent = 'Format tidak didukung. Pilih JPG, PNG, atau PDF.';
        metaEl.className = 'mt-2 text-xs font-medium text-red-700';
        return;
      }

      if (file.size > MAX_BYTES) {
        input.value = '';
        metaEl.textContent = 'Ukuran melebihi 5 MB (' + formatSize(file.size) + ').';
        metaEl.className = 'mt-2 text-xs font-medium text-red-700';
        return;
      }

      const reader = new FileReader();
      metaEl.textContent = 'Membaca file...';
      metaEl.className = 'mt-2 text-xs text-slate-600';

      reader.onload = function (ev) {
        fileBuffers[key] = {
          name: file.name,
          mimeType: file.type,
          size: file.size,
          data: ev.target.result
        };
        metaEl.textContent = 'Siap: ' + file.name + ' (' + formatSize(file.size) + ')';
        metaEl.className = 'mt-2 text-xs font-medium text-emerald-700 break-all';
      };

      reader.onerror = function () {
        metaEl.textContent = 'Gagal membaca file. Silakan pilih ulang.';
        metaEl.className = 'mt-2 text-xs font-medium text-red-700';
      };

      reader.readAsDataURL(file);
    }

    function setSubmitLoading(isLoading) {
      document.getElementById('btn-submit').disabled = isLoading;
      document.getElementById('submit-spinner').classList.toggle('hidden', !isLoading);
      document.getElementById('submit-label').textContent = isLoading ? 'Mengunggah ke Drive...' : 'Kirim Berkas';
    }

    function handleSubmitForm(e) {
      e.preventDefault();
      const errBox = document.getElementById('upload-error-box');
      const okBox = document.getElementById('upload-success-box');
      errBox.classList.add('hidden');
      okBox.classList.add('hidden');

      const namaLengkap = document.getElementById('namaLengkap').value.trim();
      const nisn = document.getElementById('nisn').value.trim();
      const noWa = document.getElementById('noWa').value.trim();

      if (!namaLengkap || !nisn || !noWa) {
        errBox.textContent = 'Harap lengkapi Nama Lengkap, NISN/NIK, dan Nomor WhatsApp.';
        errBox.classList.remove('hidden');
        return;
      }

      if (!fileBuffers.ijazah || !fileBuffers.kk || !fileBuffers.akta) {
        errBox.textContent = 'File Ijazah, Kartu Keluarga (KK), dan Akta Kelahiran wajib dipilih serta selesai dibaca.';
        errBox.classList.remove('hidden');
        return;
      }

      setSubmitLoading(true);

      const payload = {
        namaLengkap: namaLengkap,
        nisn: nisn,
        noWa: noWa,
        files: {
          ijazah: fileBuffers.ijazah,
          kk: fileBuffers.kk,
          akta: fileBuffers.akta,
          lain: fileBuffers.lain
        }
      };

      google.script.run
        .withSuccessHandler(function (res) {
          setSubmitLoading(false);
          if (!res || !res.success) {
            errBox.textContent = (res && res.message) ? res.message : 'Gagal menyimpan berkas.';
            errBox.classList.remove('hidden');
            return;
          }

          lastSuccessId = res.idPengajuan;
          document.getElementById('success-id-text').textContent = res.idPengajuan;
          okBox.classList.remove('hidden');
          document.getElementById('upload-form').reset();
          fileBuffers = { ijazah: null, kk: null, akta: null, lain: null };
          ['ijazah', 'kk', 'akta', 'lain'].forEach(function (k) {
            const m = document.getElementById('meta-' + k);
            m.textContent = k === 'lain' ? 'Opsional (misal: piagam, KIP, surat domisili)' : 'Belum ada file dipilih';
            m.className = 'mt-2 text-xs text-slate-500';
          });
          showToast('Berkas berhasil dikirim! ID: ' + res.idPengajuan, 'success');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        })
        .withFailureHandler(function (err) {
          setSubmitLoading(false);
          errBox.textContent = 'Terjadi kesalahan koneksi: ' + (err && err.message ? err.message : 'Tidak diketahui');
          errBox.classList.remove('hidden');
        })
        .submitBerkas(payload);
    }

    function copySuccessId() {
      if (!lastSuccessId) return;
      navigator.clipboard.writeText(lastSuccessId).then(function () {
        showToast('ID Pengajuan disalin: ' + lastSuccessId, 'success');
      });
    }

    function goCheckStatusFromSuccess() {
      if (!lastSuccessId) return;
      document.getElementById('status-query').value = lastSuccessId;
      switchTab('status');
      handleCheckStatus();
    }

    function statusBadgeHtml(status) {
      if (status === 'Disetujui') {
        return '<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">Disetujui</span>';
      }
      if (status === 'Ditolak') {
        return '<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 px-2.5 py-1 rounded-md">Ditolak</span>';
      }
      return '<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">Menunggu</span>';
    }

    function docLinkBtn(label, url) {
      if (!url) return '';
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" ' +
        'class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap">' +
        esc(label) + ' &#8599;</a>';
    }

    function handleCheckStatus(e) {
      if (e) e.preventDefault();
      const query = document.getElementById('status-query').value.trim();
      const area = document.getElementById('status-result-area');
      const spinner = document.getElementById('status-spinner');
      if (!query) return;

      spinner.classList.remove('hidden');
      area.innerHTML = '';

      google.script.run
        .withSuccessHandler(function (res) {
          spinner.classList.add('hidden');
          if (!res || !res.success) {
            area.innerHTML = '<div class="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">' + esc(res ? res.message : 'Gagal memeriksa status.') + '</div>';
            return;
          }

          if (!res.results || res.results.length === 0) {
            area.innerHTML = '<div class="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">' +
              'Data pengajuan untuk <span class="font-mono font-semibold text-slate-900">' + esc(query) + '</span> tidak ditemukan. Pastikan ID Pengajuan atau NISN/NIK sudah benar.</div>';
            return;
          }

          area.innerHTML = res.results.map(function (item) {
            const noteBlock = item.status === 'Ditolak' && item.catatanAdmin
              ? '<div class="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900">' +
                '<p class="font-semibold text-xs text-red-800 mb-1">Catatan Admin (Alasan Penolakan)</p>' +
                '<p>' + esc(item.catatanAdmin) + '</p></div>'
              : (item.catatanAdmin
                  ? '<div class="mt-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">' +
                    '<p class="font-semibold text-xs text-slate-600 mb-1">Catatan Admin</p>' +
                    '<p>' + esc(item.catatanAdmin) + '</p></div>'
                  : '');

            return '<div class="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">' +
              '<div class="flex flex-wrap items-start justify-between gap-3">' +
                '<div>' +
                  '<p class="text-xs font-mono text-slate-500 tabular-nums">' + esc(item.idPengajuan) + ' · ' + esc(item.timestamp) + '</p>' +
                  '<h3 class="mt-1 text-lg font-bold text-slate-900">' + esc(item.namaLengkap) + '</h3>' +
                  '<p class="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">NISN/NIK: ' + esc(item.nisn) + '</p>' +
                '</div>' +
                statusBadgeHtml(item.status) +
              '</div>' +
              noteBlock +
              '<div class="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">' +
                docLinkBtn('Lihat Ijazah', item.linkIjazah) +
                docLinkBtn('Lihat KK', item.linkKK) +
                docLinkBtn('Lihat Akta', item.linkAkta) +
                docLinkBtn('Berkas Lain', item.linkLain) +
              '</div>' +
            '</div>';
          }).join('');
        })
        .withFailureHandler(function (err) {
          spinner.classList.add('hidden');
          area.innerHTML = '<div class="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">Gagal terhubung: ' + esc(err ? err.message : '') + '</div>';
        })
        .cekStatus(query);
    }

    function showAdminLogin() {
      document.getElementById('admin-login-view').classList.remove('hidden');
      document.getElementById('admin-dashboard-view').classList.add('hidden');
    }

    function showAdminDashboard() {
      document.getElementById('admin-login-view').classList.add('hidden');
      document.getElementById('admin-dashboard-view').classList.remove('hidden');
      loadAdminData();
    }

    function handleAdminLogin(e) {
      e.preventDefault();
      const errEl = document.getElementById('admin-login-error');
      const btn = document.getElementById('btn-admin-login');
      const password = document.getElementById('admin-password').value;

      errEl.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Memeriksa...';

      google.script.run
        .withSuccessHandler(function (res) {
          btn.disabled = false;
          btn.textContent = 'Masuk';
          if (!res || !res.success) {
            errEl.textContent = (res && res.message) ? res.message : 'Login gagal.';
            errEl.classList.remove('hidden');
            return;
          }
          adminToken = res.token;
          sessionStorage.setItem('gas_admin_token', adminToken);
          document.getElementById('admin-password').value = '';
          showAdminDashboard();
        })
        .withFailureHandler(function (err) {
          btn.disabled = false;
          btn.textContent = 'Masuk';
          errEl.textContent = 'Gagal terhubung: ' + (err ? err.message : '');
          errEl.classList.remove('hidden');
        })
        .adminLogin(password);
    }

    function handleAdminLogout() {
      const oldToken = adminToken;
      adminToken = '';
      sessionStorage.removeItem('gas_admin_token');
      showAdminLogin();
      if (oldToken) {
        google.script.run.adminLogout(oldToken);
      }
    }

    function loadAdminData() {
      if (!adminToken) {
        showAdminLogin();
        return;
      }

      google.script.run
        .withSuccessHandler(function (res) {
          if (!res || !res.success) {
            if (res && res.unauthorized) {
              handleAdminLogout();
              showToast('Sesi berakhir, silakan login ulang.', 'error');
              return;
            }
            showToast(res ? res.message : 'Gagal memuat data.', 'error');
            return;
          }

          adminRows = res.rows || [];
          const stats = res.stats || { total: 0, menunggu: 0, disetujui: 0, ditolak: 0 };
          document.getElementById('stat-total').textContent = stats.total;
          document.getElementById('stat-menunggu').textContent = stats.menunggu;
          document.getElementById('stat-disetujui').textContent = stats.disetujui;
          document.getElementById('stat-ditolak').textContent = stats.ditolak;
          renderAdminTable();
        })
        .withFailureHandler(function (err) {
          showToast('Gagal mengambil data: ' + (err ? err.message : ''), 'error');
        })
        .getAdminData(adminToken);
    }

    function setAdminFilter(status) {
      currentFilter = status;
      ['Semua', 'Menunggu', 'Disetujui', 'Ditolak'].forEach(function (s) {
        const btn = document.getElementById('filter-' + s);
        if (s === status) {
          btn.className = 'px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0F4C5C] text-white transition-colors';
        } else {
          btn.className = 'px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors';
        }
      });
      renderAdminTable();
    }

    function buildWaLink(row) {
      let digits = String(row.noWa || '').replace(/\\D/g, '');
      if (digits.startsWith('0')) digits = '62' + digits.substring(1);
      else if (digits.startsWith('8')) digits = '62' + digits;

      let msg = 'Halo ' + row.namaLengkap + ', terkait berkas pendaftaran Anda dengan ID ' + row.idPengajuan + '.';
      if (row.status === 'Disetujui') {
        msg += ' Berkas Anda telah diverifikasi dan dinyatakan DISETUJUI.';
      } else if (row.status === 'Ditolak') {
        msg += ' Mohon maaf, berkas Anda DITOLAK dengan alasan: "' + (row.catatanAdmin || 'Mohon periksa kelengkapan dokumen') + '". Silakan kirim ulang berkas perbaikan.';
      } else {
        msg += ' Status saat ini masih Menunggu verifikasi.';
      }
      return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(msg);
    }

    function renderAdminTable() {
      const q = document.getElementById('admin-search').value.trim().toLowerCase();
      const tbody = document.getElementById('admin-table-body');
      const empty = document.getElementById('admin-empty-state');

      lastFilteredRows = adminRows.filter(function (row) {
        const matchStatus = currentFilter === 'Semua' || row.status === currentFilter;
        const matchQuery = !q ||
          row.namaLengkap.toLowerCase().indexOf(q) !== -1 ||
          row.nisn.toLowerCase().indexOf(q) !== -1 ||
          row.idPengajuan.toLowerCase().indexOf(q) !== -1;
        return matchStatus && matchQuery;
      });

      if (lastFilteredRows.length === 0) {
        tbody.innerHTML = '';
        empty.classList.remove('hidden');
        return;
      }

      empty.classList.add('hidden');
      tbody.innerHTML = lastFilteredRows.map(function (row, idx) {
        const waBtn = SHOW_WA_BUTTON && row.noWa
          ? '<a href="' + esc(buildWaLink(row)) + '" target="_blank" rel="noopener noreferrer" ' +
            'class="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 whitespace-nowrap">Kirim WA</a>'
          : '';

        return '<tr class="hover:bg-slate-50/70 align-top">' +
          '<td class="py-3.5 px-4 whitespace-nowrap">' +
            '<div class="font-mono text-xs font-semibold text-slate-900 tabular-nums">' + esc(row.idPengajuan) + '</div>' +
            '<div class="text-xs text-slate-500 mt-0.5 tabular-nums">' + esc(row.timestamp) + '</div>' +
          '</td>' +
          '<td class="py-3.5 px-4">' +
            '<div class="font-semibold text-slate-900">' + esc(row.namaLengkap) + '</div>' +
            '<div class="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">NISN/NIK: ' + esc(row.nisn) + '</div>' +
            '<div class="text-xs font-mono text-slate-500 tabular-nums">WA: ' + esc(row.noWa) + '</div>' +
          '</td>' +
          '<td class="py-3.5 px-4">' +
            '<div class="flex flex-wrap gap-1.5">' +
              docLinkBtn('Ijazah', row.linkIjazah) +
              docLinkBtn('KK', row.linkKK) +
              docLinkBtn('Akta', row.linkAkta) +
              docLinkBtn('Lainnya', row.linkLain) +
            '</div>' +
          '</td>' +
          '<td class="py-3.5 px-4 max-w-xs">' +
            statusBadgeHtml(row.status) +
            (row.catatanAdmin ? '<p class="mt-1.5 text-xs text-slate-600 leading-relaxed">' + esc(row.catatanAdmin) + '</p>' : '') +
          '</td>' +
          '<td class="py-3.5 px-4 text-right">' +
            '<div class="flex items-center justify-end flex-wrap gap-1.5">' +
              '<button type="button" onclick="approveByIndex(' + idx + ')" ' +
                'class="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap">Setujui</button>' +
              '<button type="button" onclick="openRejectByIndex(' + idx + ')" ' +
                'class="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700 whitespace-nowrap">Tolak</button>' +
              waBtn +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('');
    }

    function approveByIndex(idx) {
      const row = lastFilteredRows[idx];
      if (!row) return;
      const idPengajuan = row.idPengajuan;

      google.script.run
        .withSuccessHandler(function (res) {
          if (!res || !res.success) {
            if (res && res.unauthorized) handleAdminLogout();
            showToast(res ? res.message : 'Gagal menyetujui berkas.', 'error');
            return;
          }
          showToast(idPengajuan + ' berhasil disetujui.', 'success');
          loadAdminData();
        })
        .withFailureHandler(function (err) {
          showToast('Kesalahan: ' + (err ? err.message : ''), 'error');
        })
        .updateStatus(adminToken, idPengajuan, 'Disetujui', 'Berkas telah diverifikasi dan lengkap.');
    }

    function openRejectByIndex(idx) {
      const row = lastFilteredRows[idx];
      if (!row) return;
      rejectingId = row.idPengajuan;
      document.getElementById('reject-modal-meta').textContent = row.idPengajuan + ' · ' + row.namaLengkap;
      document.getElementById('reject-reason').value = '';
      document.getElementById('reject-error').classList.add('hidden');
      document.getElementById('reject-modal').classList.remove('hidden');
      document.getElementById('reject-reason').focus();
    }

    function closeRejectModal() {
      rejectingId = '';
      document.getElementById('reject-modal').classList.add('hidden');
    }

    function confirmReject() {
      const reason = document.getElementById('reject-reason').value.trim();
      const errEl = document.getElementById('reject-error');
      const btn = document.getElementById('btn-confirm-reject');

      if (!reason) {
        errEl.textContent = 'Alasan penolakan wajib diisi.';
        errEl.classList.remove('hidden');
        return;
      }

      errEl.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';

      google.script.run
        .withSuccessHandler(function (res) {
          btn.disabled = false;
          btn.textContent = 'Konfirmasi Tolak';
          if (!res || !res.success) {
            if (res && res.unauthorized) {
              closeRejectModal();
              handleAdminLogout();
            }
            errEl.textContent = res ? res.message : 'Gagal menyimpan penolakan.';
            errEl.classList.remove('hidden');
            return;
          }
          closeRejectModal();
          showToast(res.idPengajuan + ' ditolak beserta catatan admin.', 'success');
          loadAdminData();
        })
        .withFailureHandler(function (err) {
          btn.disabled = false;
          btn.textContent = 'Konfirmasi Tolak';
          errEl.textContent = 'Kesalahan: ' + (err ? err.message : '');
          errEl.classList.remove('hidden');
        })
        .updateStatus(adminToken, rejectingId, 'Ditolak', reason);
    }
  </script>
</body>
</html>`;
}
