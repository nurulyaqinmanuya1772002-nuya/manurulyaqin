import type { SubmissionRecord } from '../types/portal';

function makeDocSvgUrl(title: string, holder: string, idNumber: string, docType: string): string {
  const safe = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <rect width="800" height="520" fill="#f8fafc"/>
    <rect x="28" y="28" width="744" height="464" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" rx="8"/>
    <rect x="28" y="28" width="744" height="72" fill="#0f4c5c" rx="8"/>
    <rect x="28" y="76" width="744" height="24" fill="#0f4c5c"/>
    <text x="56" y="71" font-family="sans-serif" font-size="22" font-weight="700" fill="#ffffff">${safe(title)}</text>
    <text x="744" y="70" font-family="monospace" font-size="13" fill="#cfe2e7" text-anchor="end">PRATINJAU SIMULASI</text>
    <text x="56" y="150" font-family="sans-serif" font-size="13" fill="#64748b">Jenis Dokumen</text>
    <text x="56" y="176" font-family="sans-serif" font-size="20" font-weight="600" fill="#0f172a">${safe(docType)}</text>
    <line x1="56" y1="200" x2="744" y2="200" stroke="#e2e8f0" stroke-width="1"/>
    <text x="56" y="240" font-family="sans-serif" font-size="13" fill="#64748b">Nama Pemilik</text>
    <text x="56" y="266" font-family="sans-serif" font-size="18" font-weight="600" fill="#0f172a">${safe(holder)}</text>
    <text x="56" y="314" font-family="sans-serif" font-size="13" fill="#64748b">NISN / NIK</text>
    <text x="56" y="340" font-family="monospace" font-size="18" fill="#0f172a">${safe(idNumber)}</text>
    <rect x="56" y="384" width="688" height="68" fill="#f1f5f9" rx="6"/>
    <text x="76" y="414" font-family="sans-serif" font-size="13" fill="#334155">Dokumen contoh untuk simulasi verifikasi di browser.</text>
    <text x="76" y="434" font-family="sans-serif" font-size="12" fill="#64748b">Pada aplikasi Google Apps Script asli, tombol Lihat Berkas langsung membuka file Google Drive.</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const INITIAL_SUBMISSIONS: SubmissionRecord[] = [
  {
    idPengajuan: 'REG-20261219-001',
    timestamp: '19/12/2026 08:15',
    namaLengkap: 'Aulia Rahman Pratama',
    nisn: '0084129901',
    noWa: '081234567890',
    files: {
      ijazah: {
        fileName: '0084129901_Ijazah_Aulia_Rahman_Pratama.pdf',
        originalName: 'ijazah_aulia.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1248000,
        previewUrl: makeDocSvgUrl('Scan Ijazah / SKL', 'Aulia Rahman Pratama', '0084129901', 'Ijazah Terakhir'),
      },
      kk: {
        fileName: '0084129901_KK_Aulia_Rahman_Pratama.jpg',
        originalName: 'kk_keluarga.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 842000,
        previewUrl: makeDocSvgUrl('Kartu Keluarga', 'Aulia Rahman Pratama', '0084129901', 'Kartu Keluarga (KK)'),
      },
      akta: {
        fileName: '0084129901_Akta_Kelahiran_Aulia_Rahman_Pratama.jpg',
        originalName: 'akta_aulia.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 715000,
        previewUrl: makeDocSvgUrl('Akta Kelahiran', 'Aulia Rahman Pratama', '0084129901', 'Akta Kelahiran'),
      },
      lain: {
        fileName: '0084129901_Berkas_Lain_Aulia_Rahman_Pratama.pdf',
        originalName: 'sertifikat_prestasi.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 420000,
        previewUrl: makeDocSvgUrl('Berkas Pendukung', 'Aulia Rahman Pratama', '0084129901', 'Piagam Prestasi Kabupaten'),
      },
    },
    status: 'Menunggu',
    catatanAdmin: '',
  },
  {
    idPengajuan: 'REG-20261219-002',
    timestamp: '19/12/2026 09:42',
    namaLengkap: 'Siti Rahmawati',
    nisn: '0079882104',
    noWa: '085611223344',
    files: {
      ijazah: {
        fileName: '0079882104_Ijazah_Siti_Rahmawati.pdf',
        originalName: 'ijazah_siti.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1580000,
        previewUrl: makeDocSvgUrl('Scan Ijazah / SKL', 'Siti Rahmawati', '0079882104', 'Ijazah Terakhir'),
      },
      kk: {
        fileName: '0079882104_KK_Siti_Rahmawati.png',
        originalName: 'kk_siti.png',
        mimeType: 'image/png',
        sizeBytes: 912000,
        previewUrl: makeDocSvgUrl('Kartu Keluarga', 'Siti Rahmawati', '0079882104', 'Kartu Keluarga (KK)'),
      },
      akta: {
        fileName: '0079882104_Akta_Kelahiran_Siti_Rahmawati.pdf',
        originalName: 'akta_siti.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 634000,
        previewUrl: makeDocSvgUrl('Akta Kelahiran', 'Siti Rahmawati', '0079882104', 'Akta Kelahiran'),
      },
      lain: null,
    },
    status: 'Disetujui',
    catatanAdmin: 'Seluruh dokumen terbaca jelas dan sesuai data pendaftaran.',
  },
  {
    idPengajuan: 'REG-20261218-003',
    timestamp: '18/12/2026 15:08',
    namaLengkap: 'Rizky Hidayatullah',
    nisn: '0082110477',
    noWa: '082199887766',
    files: {
      ijazah: {
        fileName: '0082110477_Ijazah_Rizky_Hidayatullah.jpg',
        originalName: 'foto_ijazah_rizky.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 620000,
        previewUrl: makeDocSvgUrl('Scan Ijazah / SKL', 'Rizky Hidayatullah', '0082110477', 'Ijazah Terakhir'),
      },
      kk: {
        fileName: '0082110477_KK_Rizky_Hidayatullah.jpg',
        originalName: 'foto_kk_buram.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 510000,
        previewUrl: makeDocSvgUrl('Kartu Keluarga', 'Rizky Hidayatullah', '0082110477', 'Kartu Keluarga (KK)'),
      },
      akta: {
        fileName: '0082110477_Akta_Kelahiran_Rizky_Hidayatullah.pdf',
        originalName: 'akta_rizky.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 780000,
        previewUrl: makeDocSvgUrl('Akta Kelahiran', 'Rizky Hidayatullah', '0082110477', 'Akta Kelahiran'),
      },
      lain: null,
    },
    status: 'Ditolak',
    catatanAdmin: 'Foto Kartu Keluarga (KK) terpotong pada bagian nomor KK dan kurang jelas dibaca. Mohon unggah ulang scan KK yang utuh.',
  },
];
