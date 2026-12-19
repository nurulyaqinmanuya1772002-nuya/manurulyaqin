import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { buildCodeGs, buildIndexHtml } from '../data/gasTemplates';
import type { GasConfig } from '../types/portal';
import { downloadTextFile } from '../utils/helpers';

interface GasCodeHubViewProps {
  config: GasConfig;
  onChangeConfig: (next: GasConfig) => void;
  onNotify: (message: string, type: 'success' | 'error') => void;
}

const SHEET_COLUMNS = [
  { col: 'A', name: 'ID Pengajuan' },
  { col: 'B', name: 'Timestamp' },
  { col: 'C', name: 'Nama Lengkap' },
  { col: 'D', name: 'NISN/NIK' },
  { col: 'E', name: 'No WhatsApp' },
  { col: 'F', name: 'Link Ijazah' },
  { col: 'G', name: 'Link KK' },
  { col: 'H', name: 'Link Akta' },
  { col: 'I', name: 'Link Berkas Lain' },
  { col: 'J', name: 'Status Verifikasi' },
  { col: 'K', name: 'Catatan Admin' },
];

export const GasCodeHubView: React.FC<GasCodeHubViewProps> = ({
  config,
  onChangeConfig,
  onNotify,
}) => {
  const [selectedFile, setSelectedFile] = useState<'code' | 'index' | 'guide'>('code');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const codeGs = useMemo(() => buildCodeGs(config), [config]);
  const indexHtml = useMemo(() => buildIndexHtml(config), [config]);

  const codeGsLines = useMemo(() => codeGs.split('\n').length, [codeGs]);
  const indexHtmlLines = useMemo(() => indexHtml.split('\n').length, [indexHtml]);

  const handleCopy = (label: string, content: string, key: string) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedKey(key);
      onNotify(`${label} berhasil disalin ke clipboard.`, 'success');
      setTimeout(() => setCopiedKey((curr) => (curr === key ? '' : curr)), 2000);
    });
  };

  const handleDownload = (filename: string, content: string) => {
    downloadTextFile(filename, content);
    onNotify(`Mengunduh ${filename}...`, 'success');
  };

  const updateField = <K extends keyof GasConfig>(key: K, value: GasConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Kode Siap Pakai (Code.gs &amp; Index.html)
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-[70ch] leading-relaxed">
            Atur konfigurasi di bawah ini untuk otomatis memperbarui isi <span className="font-mono text-slate-800">Code.gs</span> dan <span className="font-mono text-slate-800">Index.html</span> secara utuh tanpa dipotong, lalu salin atau unduh langsung ke Google Apps Script.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleDownload('Code.gs', codeGs)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F4C5C] text-white hover:bg-[#0B3945] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Unduh Code.gs
          </button>
          <button
            type="button"
            onClick={() => handleDownload('Index.html', indexHtml)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Unduh Index.html
          </button>
        </div>
      </div>

      {/* Panel Konfigurasi Langsung */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Konfigurasi Otomatis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nilai yang Anda isi di sini langsung tertulis ke bagian atas <span className="font-mono">Code.gs</span> dan judul <span className="font-mono">Index.html</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="cfg-folder" className="block text-xs font-semibold text-slate-700 mb-1.5">
              FOLDER_ID (Google Drive)
            </label>
            <input
              id="cfg-folder"
              type="text"
              value={config.folderId}
              onChange={(e) => updateField('folderId', e.target.value)}
              placeholder="1AbCdEfGhIjKlMnOpQrStUv..."
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label htmlFor="cfg-sheet" className="block text-xs font-semibold text-slate-700 mb-1.5">
              NAMA_SHEET (Google Sheets)
            </label>
            <input
              id="cfg-sheet"
              type="text"
              value={config.namaSheet}
              onChange={(e) => updateField('namaSheet', e.target.value)}
              placeholder="Data_Pendaftar"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label htmlFor="cfg-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
              PASSWORD_ADMIN
            </label>
            <input
              id="cfg-pass"
              type="text"
              value={config.passwordAdmin}
              onChange={(e) => updateField('passwordAdmin', e.target.value)}
              placeholder="admin123"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label htmlFor="cfg-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul Aplikasi Web
            </label>
            <input
              id="cfg-title"
              type="text"
              value={config.namaPortal}
              onChange={(e) => updateField('namaPortal', e.target.value)}
              placeholder="Portal Berkas PPDB"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label htmlFor="cfg-inst" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Instansi / Panitia
            </label>
            <input
              id="cfg-inst"
              type="text"
              value={config.namaInstansi}
              onChange={(e) => updateField('namaInstansi', e.target.value)}
              placeholder="Panitia Pendaftaran & Administrasi"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
            />
          </div>

          <div className="flex flex-col justify-center gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.autoShareDrive}
                onChange={(e) => updateField('autoShareDrive', e.target.checked)}
                className="rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
              />
              Otomatis atur akses Drive: Anyone with link (Viewer)
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeWhatsappButton}
                onChange={(e) => updateField('includeWhatsappButton', e.target.checked)}
                className="rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
              />
              Sertakan tombol Kirim WA di tabel Admin
            </label>
          </div>
        </div>
      </div>

      {/* Selector Tab File / Panduan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setSelectedFile('code')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              selectedFile === 'code'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Code.gs <span className="font-mono text-slate-400 ml-1 tabular-nums">{codeGsLines} baris</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedFile('index')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              selectedFile === 'index'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Index.html <span className="font-mono text-slate-400 ml-1 tabular-nums">{indexHtmlLines} baris</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedFile('guide')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              selectedFile === 'guide'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Panduan Deploy
          </button>
        </div>

        {selectedFile !== 'guide' && (
          <button
            type="button"
            onClick={() =>
              selectedFile === 'code'
                ? handleCopy('Code.gs', codeGs, 'code')
                : handleCopy('Index.html', indexHtml, 'index')
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {copiedKey === selectedFile ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Salin {selectedFile === 'code' ? 'Code.gs' : 'Index.html'}
              </>
            )}
          </button>
        )}
      </div>

      {/* Viewer Kode Code.gs / Index.html */}
      {selectedFile !== 'guide' && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono text-slate-200">
              {selectedFile === 'code' ? 'Code.gs' : 'Index.html'}
            </span>
            <span>Utuh · Siap tempel ke editor Google Apps Script</span>
          </div>
          <pre className="code-scroll p-4 sm:p-5 text-[12px] leading-relaxed font-mono text-slate-200 overflow-auto max-h-[62vh]">
            <code>{selectedFile === 'code' ? codeGs : indexHtml}</code>
          </pre>
        </div>
      )}

      {/* Panduan Deploy */}
      {selectedFile === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-900">
              Langkah Deploy Web App (Akses Publik)
            </h2>

            <ol className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#EAF2F4] text-[#0F4C5C] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <p className="font-semibold text-slate-900">Siapkan Folder Google Drive</p>
                  <p className="mt-0.5 text-slate-600">
                    Buat folder baru di Google Drive (misal: <span className="font-medium">Berkas Pendaftaran 2026</span>). Salin <span className="font-mono text-xs text-slate-800">FOLDER_ID</span> dari URL setelah bagian <span className="font-mono text-xs text-slate-800">/folders/</span>. Disarankan mengatur akses folder ke <span className="font-medium">Siapa saja yang memiliki link dapat melihat (Viewer)</span> agar admin dapat membuka file tanpa kendala izin.
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#EAF2F4] text-[#0F4C5C] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <p className="font-semibold text-slate-900">Buat Google Sheets &amp; Buka Apps Script</p>
                  <p className="mt-0.5 text-slate-600">
                    Buat file Google Sheets baru, lalu klik menu <span className="font-medium">Ekstensi &rarr; Apps Script</span>. Pastikan nama tab sheet sesuai dengan variabel <span className="font-mono text-xs text-slate-800">NAMA_SHEET</span> (header akan dibuat otomatis jika sheet masih kosong).
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#EAF2F4] text-[#0F4C5C] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <p className="font-semibold text-slate-900">Tempel Code.gs dan Buat File Index.html</p>
                  <p className="mt-0.5 text-slate-600">
                    Ganti seluruh isi <span className="font-mono text-xs text-slate-800">Code.gs</span> dengan kode dari tab sebelah. Selanjutnya klik tanda <span className="font-medium">+ &rarr; HTML</span>, beri nama persis <span className="font-mono text-xs text-slate-800">Index</span> (huruf I kapital, tanpa menulis .html lagi), lalu tempel seluruh isi <span className="font-mono text-xs text-slate-800">Index.html</span> dan tekan Simpan (Ctrl+S).
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#EAF2F4] text-[#0F4C5C] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  4
                </span>
                <div>
                  <p className="font-semibold text-slate-900">Jalankan setupAwal() untuk Otorisasi</p>
                  <p className="mt-0.5 text-slate-600">
                    Di toolbar editor Apps Script, pilih fungsi <span className="font-mono text-xs text-slate-800">setupAwal</span> lalu klik <span className="font-medium">Jalankan (Run)</span>. Berikan izin akses Google Sheets dan Drive (jika muncul peringatan aplikasi belum diverifikasi, klik <span className="font-medium">Lanjutan &rarr; Buka proyek</span>). Fungsi ini sekaligus membuat header kolom di Sheets dan memvalidasi <span className="font-mono text-xs text-slate-800">FOLDER_ID</span>.
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#EAF2F4] text-[#0F4C5C] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  5
                </span>
                <div>
                  <p className="font-semibold text-slate-900">Deploy sebagai Aplikasi Web Publik</p>
                  <p className="mt-0.5 text-slate-600">
                    Klik tombol <span className="font-medium">Terapkan (Deploy) &rarr; Deployment baru</span>. Pilih jenis <span className="font-medium">Aplikasi web (Web app)</span>. Atur <span className="font-medium">Jalankan sebagai (Execute as): Saya (Me)</span> dan <span className="font-medium">Yang memiliki akses (Who has access): Siapa saja (Anyone)</span>. Klik Deploy lalu bagikan URL Web App kepada pendaftar.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Struktur Kolom Google Sheets</h2>
            <p className="text-xs text-slate-500">
              Dibuat otomatis pada baris 1 saat <span className="font-mono">setupAwal()</span> atau saat Web App pertama dibuka.
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {SHEET_COLUMNS.map((c) => (
                <div
                  key={c.col}
                  className="px-3 py-2 flex items-center justify-between text-xs bg-white"
                >
                  <span className="font-mono text-slate-400">Kolom {c.col}</span>
                  <span className="font-medium text-slate-800">{c.name}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Setiap perubahan kode di Apps Script harus disertai <span className="font-medium text-slate-700">Kelola deployment &rarr; Edit &rarr; Versi baru</span> agar perubahan langsung aktif di URL publik.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
