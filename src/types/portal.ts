export type VerificationStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export type DocKey = 'ijazah' | 'kk' | 'akta' | 'lain';

export interface UploadedDocMeta {
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
}

export interface SubmissionRecord {
  idPengajuan: string;
  timestamp: string;
  namaLengkap: string;
  nisn: string;
  noWa: string;
  files: {
    ijazah: UploadedDocMeta | null;
    kk: UploadedDocMeta | null;
    akta: UploadedDocMeta | null;
    lain: UploadedDocMeta | null;
  };
  status: VerificationStatus;
  catatanAdmin: string;
}

export interface GasConfig {
  folderId: string;
  namaSheet: string;
  passwordAdmin: string;
  namaPortal: string;
  namaInstansi: string;
  autoShareDrive: boolean;
  includeWhatsappButton: boolean;
}

export type ActiveTab = 'upload' | 'status' | 'admin' | 'code';
