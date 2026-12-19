import React, { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { DocKey, SubmissionRecord, UploadedDocMeta } from '../types/portal';
import { DOC_LABELS } from '../utils/helpers';
import { StatusIndicator } from './StatusIndicator';

interface StatusCheckViewProps {
  records: SubmissionRecord[];
  initialQuery: string;
  onPreviewDoc: (doc: UploadedDocMeta, ownerName: string) => void;
}

export const StatusCheckView: React.FC<StatusCheckViewProps> = ({
  records,
  initialQuery,
  onPreviewDoc,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setSubmittedQuery(initialQuery);
    }
  }, [initialQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(query.trim());
  };

  const normalized = submittedQuery.trim().toLowerCase();
  const matches = normalized
    ? records.filter(
        (r) =>
          r.idPengajuan.toLowerCase() === normalized ||
          r.nisn.toLowerCase() === normalized
      )
    : [];

  const docKeys: DocKey[] = ['ijazah', 'kk', 'akta', 'lain'];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Cek Status Verifikasi
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Masukkan ID Pengajuan atau NISN/NIK untuk melihat status pemeriksaan berkas beserta catatan admin secara langsung.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: REG-20261219-001 atau 0082110477"
            className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Cari Status
        </button>
      </form>

      {/* Shortcut cepat untuk mencoba data contoh */}
      {!submittedQuery && records.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
          <span>Coba contoh:</span>
          {records.slice(0, 3).map((rec) => (
            <button
              key={rec.idPengajuan}
              type="button"
              onClick={() => {
                setQuery(rec.idPengajuan);
                setSubmittedQuery(rec.idPengajuan);
              }}
              className="font-mono text-[#0F4C5C] underline underline-offset-4 hover:text-[#0B3945] whitespace-nowrap"
            >
              {rec.idPengajuan} ({rec.status})
            </button>
          ))}
        </div>
      )}

      {submittedQuery && matches.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">Data pengajuan tidak ditemukan</p>
          <p className="mt-1 text-xs text-slate-500">
            Tidak ada berkas yang cocok dengan <span className="font-mono text-slate-700">{submittedQuery}</span>. Periksa kembali penulisan ID Pengajuan atau NISN/NIK Anda.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {matches.map((item) => (
          <div
            key={item.idPengajuan}
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                  <span>{item.idPengajuan}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.timestamp}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900">{item.namaLengkap}</h2>
                <p className="mt-0.5 text-xs font-mono text-slate-600 tabular-nums">
                  NISN/NIK: {item.nisn}
                </p>
              </div>
              <div className="pt-0.5">
                <StatusIndicator status={item.status} />
              </div>
            </div>

            {item.status === 'Ditolak' && (
              <div className="mt-4 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900">
                <p className="text-xs font-semibold text-red-800 mb-1">
                  Catatan Admin (Alasan Penolakan)
                </p>
                <p className="leading-relaxed">
                  {item.catatanAdmin || 'Dokumen perlu diperbaiki dan diunggah ulang.'}
                </p>
              </div>
            )}

            {item.status === 'Disetujui' && (
              <div className="mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                <p className="text-xs font-semibold text-emerald-800 mb-1">
                  Hasil Verifikasi
                </p>
                <p className="leading-relaxed">
                  {item.catatanAdmin || 'Berkas telah diverifikasi dan dinyatakan lengkap.'}
                </p>
              </div>
            )}

            {item.status === 'Menunggu' && (
              <div className="mt-4 p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Berkas Anda telah diterima dan sedang menunggu antrean pemeriksaan oleh admin.
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
              {docKeys.map((key) => {
                const doc = item.files[key];
                if (!doc) return null;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onPreviewDoc(doc, item.namaLengkap)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    Lihat {DOC_LABELS[key]}
                    <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
