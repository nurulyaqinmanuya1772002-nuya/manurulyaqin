import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DocKey, SubmissionRecord, UploadedDocMeta } from '../types/portal';
import {
  ALLOWED_MIME_TYPES,
  DOC_LABELS,
  MAX_FILE_SIZE_BYTES,
  formatDriveFileName,
  formatFileSize,
  formatTimestampId,
  generateNextId,
} from '../utils/helpers';

interface UploadFormViewProps {
  institutionName: string;
  existingRecords: SubmissionRecord[];
  onSubmitSuccess: (record: SubmissionRecord) => void;
  onCheckStatus: (idPengajuan: string) => void;
  onNotify: (message: string, type: 'success' | 'error') => void;
}

const DOC_SLOTS: { key: DocKey; title: string; helper: string; required: boolean }[] = [
  {
    key: 'ijazah',
    title: 'Ijazah / SKL',
    helper: 'Scan ijazah terakhir atau Surat Keterangan Lulus.',
    required: true,
  },
  {
    key: 'kk',
    title: 'Kartu Keluarga (KK)',
    helper: 'Pastikan seluruh baris nama dan nomor KK terbaca utuh.',
    required: true,
  },
  {
    key: 'akta',
    title: 'Akta Kelahiran',
    helper: 'Foto atau scan asli Akta Kelahiran tanpa terpotong.',
    required: true,
  },
  {
    key: 'lain',
    title: 'Berkas Pendukung Lainnya',
    helper: 'Opsional: piagam prestasi, KIP, atau surat keterangan.',
    required: false,
  },
];

export const UploadFormView: React.FC<UploadFormViewProps> = ({
  institutionName,
  existingRecords,
  onSubmitSuccess,
  onCheckStatus,
  onNotify,
}) => {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [nisn, setNisn] = useState('');
  const [noWa, setNoWa] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<Record<DocKey, File | null>>({
    ijazah: null,
    kk: null,
    akta: null,
    lain: null,
  });
  const [fileErrors, setFileErrors] = useState<Partial<Record<DocKey, string>>>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successId, setSuccessId] = useState('');

  const handleFileChange = (key: DocKey, file: File | null) => {
    setFormError('');
    if (!file) {
      setSelectedFiles((prev) => ({ ...prev, [key]: null }));
      setFileErrors((prev) => ({ ...prev, [key]: undefined }));
      return;
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setSelectedFiles((prev) => ({ ...prev, [key]: null }));
      setFileErrors((prev) => ({
        ...prev,
        [key]: 'Format file tidak didukung. Gunakan JPG, PNG, atau PDF.',
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFiles((prev) => ({ ...prev, [key]: null }));
      setFileErrors((prev) => ({
        ...prev,
        [key]: `Ukuran file ${formatFileSize(file.size)} melebihi batas maksimal 5 MB.`,
      }));
      return;
    }

    setSelectedFiles((prev) => ({ ...prev, [key]: file }));
    setFileErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsDataURL(file);
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = namaLengkap.trim();
    const trimmedNisn = nisn.trim();
    const trimmedWa = noWa.trim();

    if (!trimmedName || !trimmedNisn || !trimmedWa) {
      setFormError('Nama Lengkap, NISN/NIK, dan Nomor WhatsApp wajib diisi.');
      return;
    }

    if (!selectedFiles.ijazah || !selectedFiles.kk || !selectedFiles.akta) {
      setFormError('Harap unggah Ijazah, Kartu Keluarga (KK), dan Akta Kelahiran.');
      return;
    }

    setIsSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 750));

      const convert = async (key: DocKey): Promise<UploadedDocMeta | null> => {
        const f = selectedFiles[key];
        if (!f) return null;
        const previewUrl = await fileToDataUrl(f);
        return {
          fileName: formatDriveFileName(trimmedNisn, DOC_LABELS[key], trimmedName, f.name, f.type),
          originalName: f.name,
          mimeType: f.type,
          sizeBytes: f.size,
          previewUrl,
        };
      };

      const [ijazah, kk, akta, lain] = await Promise.all([
        convert('ijazah'),
        convert('kk'),
        convert('akta'),
        convert('lain'),
      ]);

      const newId = generateNextId(existingRecords);
      const record: SubmissionRecord = {
        idPengajuan: newId,
        timestamp: formatTimestampId(new Date()),
        namaLengkap: trimmedName,
        nisn: trimmedNisn,
        noWa: trimmedWa,
        files: { ijazah, kk, akta, lain },
        status: 'Menunggu',
        catatanAdmin: '',
      };

      onSubmitSuccess(record);
      setSuccessId(newId);
      setNamaLengkap('');
      setNisn('');
      setNoWa('');
      setSelectedFiles({ ijazah: null, kk: null, akta: null, lain: null });
      setFileErrors({});
      onNotify(`Berkas berhasil dikirim dengan ID ${newId}`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setFormError('Gagal memproses file yang dipilih. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyId = () => {
    if (!successId) return;
    navigator.clipboard.writeText(successId).then(() => {
      onNotify(`ID Pengajuan ${successId} disalin.`, 'success');
    });
  };

  const previewFileNaming =
    nisn.trim() && namaLengkap.trim()
      ? formatDriveFileName(nisn.trim(), 'Ijazah', namaLengkap.trim(), 'scan.pdf', 'application/pdf')
      : '[NISN/NIK]_Ijazah_[Nama].pdf';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">{institutionName}</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
          Pengumpulan Berkas Pendaftaran
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-[65ch]">
          Lengkapi identitas dan unggah foto atau scan dokumen dalam format JPG, PNG, atau PDF dengan ukuran maksimal 5 MB per file.
        </p>
      </div>

      {successId && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-emerald-950">Berkas Berhasil Tersimpan</h2>
              <p className="mt-1 text-sm text-emerald-900">
                Simpan ID Pengajuan di bawah ini untuk memantau status verifikasi pada tab Cek Status.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span className="px-4 py-2 bg-white border border-emerald-300 rounded-lg font-mono text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
                  {successId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  Salin ID
                </button>
                <button
                  type="button"
                  onClick={() => onCheckStatus(successId)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                >
                  Cek Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {formError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm font-medium text-red-800">
          {formError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200"
      >
        <div className="p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">01. Data Pendaftar</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Data ini disimpan ke Google Sheets bersama tautan berkas di Google Drive.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="sim-nama" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                id="sim-nama"
                type="text"
                required
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="Contoh: Nadia Kusuma Putri"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label htmlFor="sim-nisn" className="block text-sm font-medium text-slate-700 mb-1.5">
                NISN / NIK <span className="text-red-600">*</span>
              </label>
              <input
                id="sim-nisn"
                type="text"
                required
                inputMode="numeric"
                value={nisn}
                onChange={(e) => setNisn(e.target.value)}
                placeholder="Contoh: 0085112299"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label htmlFor="sim-wa" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nomor WhatsApp Aktif <span className="text-red-600">*</span>
              </label>
              <input
                id="sim-wa"
                type="tel"
                required
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
              />
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">02. Unggah Berkas Dokumen</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              JPG, PNG, atau PDF · Maksimal 5 MB per file · Disimpan dengan nama otomatis di Drive.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {DOC_SLOTS.map((slot) => {
              const file = selectedFiles[slot.key];
              const err = fileErrors[slot.key];
              const inputId = `sim-file-${slot.key}`;

              return (
                <div
                  key={slot.key}
                  className={`rounded-lg border border-dashed p-4 transition-colors ${
                    err
                      ? 'border-red-300 bg-red-50/40'
                      : file
                        ? 'border-emerald-300 bg-emerald-50/30'
                        : 'border-slate-300 bg-slate-50/60 hover:border-[#0F4C5C]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <label
                        htmlFor={inputId}
                        className="text-sm font-semibold text-slate-900 cursor-pointer"
                      >
                        {slot.title}{' '}
                        {slot.required ? (
                          <span className="text-red-600">*</span>
                        ) : (
                          <span className="text-xs font-normal text-slate-500">(Opsional)</span>
                        )}
                      </label>
                      <p className="mt-0.5 text-xs text-slate-500">{slot.helper}</p>
                    </div>
                  </div>

                  <input
                    id={inputId}
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    onChange={(e) => handleFileChange(slot.key, e.target.files?.[0] || null)}
                    className="sr-only"
                  />

                  {file ? (
                    <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/80">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 truncate">{file.name}</p>
                          <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleFileChange(slot.key, null)}
                        aria-label={`Hapus file ${slot.title}`}
                        className="p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-white transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor={inputId}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Pilih File
                    </label>
                  )}

                  {err && <p className="mt-2 text-xs font-medium text-red-700">{err}</p>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50/70 rounded-b-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500">Contoh penamaan file di Google Drive:</p>
            <p className="text-xs font-mono text-slate-700 truncate">{previewFileNaming}</p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Mengunggah...
              </>
            ) : (
              'Kirim Berkas'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
