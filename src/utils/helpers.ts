import type { DocKey, SubmissionRecord } from '../types/portal';

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

export const DOC_LABELS: Record<DocKey, string> = {
  ijazah: 'Ijazah',
  kk: 'KK',
  akta: 'Akta Kelahiran',
  lain: 'Berkas Lain',
};

export function sanitizeFilePart(value: string): string {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

export function getExtension(fileName: string, mimeType: string): string {
  const parts = fileName.split('.');
  if (parts.length > 1) {
    const ext = parts[parts.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ext) return ext;
  }
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'image/png') return 'png';
  return 'jpg';
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDriveFileName(
  nisn: string,
  jenisBerkas: string,
  namaLengkap: string,
  originalName: string,
  mimeType: string
): string {
  const ext = getExtension(originalName, mimeType);
  return `${sanitizeFilePart(nisn)}_${sanitizeFilePart(jenisBerkas)}_${sanitizeFilePart(namaLengkap)}.${ext}`;
}

export function formatTimestampId(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const d = pad(date.getDate());
  const m = pad(date.getMonth() + 1);
  const y = date.getFullYear();
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${d}/${m}/${y} ${hh}:${mm}`;
}

export function generateNextId(existing: SubmissionRecord[]): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const prefix = `REG-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-`;
  let maxSeq = 0;
  for (const row of existing) {
    if (row.idPengajuan.startsWith(prefix)) {
      const seq = Number(row.idPengajuan.slice(prefix.length));
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function normalizeWhatsappNumber(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    digits = `62${digits}`;
  }
  return digits;
}

export function buildWhatsappUrl(record: SubmissionRecord): string {
  const phone = normalizeWhatsappNumber(record.noWa);
  let text = `Halo ${record.namaLengkap}, terkait pengajuan berkas pendaftaran dengan ID ${record.idPengajuan} (NISN/NIK: ${record.nisn}).`;
  if (record.status === 'Disetujui') {
    text += ' Selamat, seluruh berkas Anda telah diverifikasi dan dinyatakan DISETUJUI.';
  } else if (record.status === 'Ditolak') {
    const alasan = record.catatanAdmin || 'Mohon periksa kembali kejelasan dokumen yang diunggah.';
    text += ` Mohon maaf, berkas Anda saat ini berstatus DITOLAK dengan catatan: "${alasan}". Silakan unggah ulang berkas perbaikan melalui portal pendaftaran.`;
  } else {
    text += ' Berkas Anda saat ini sedang dalam proses pemeriksaan (Menunggu Verifikasi).';
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
