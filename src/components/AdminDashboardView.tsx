import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Lock,
  LogOut,
  MessageCircle,
  RotateCcw,
  Search,
} from 'lucide-react';
import type {
  DocKey,
  SubmissionRecord,
  UploadedDocMeta,
  VerificationStatus,
} from '../types/portal';
import { DOC_LABELS, buildWhatsappUrl } from '../utils/helpers';
import { StatusIndicator } from './StatusIndicator';

interface AdminDashboardViewProps {
  adminPassword: string;
  includeWhatsappButton: boolean;
  records: SubmissionRecord[];
  onUpdateStatus: (
    idPengajuan: string,
    status: VerificationStatus,
    catatanAdmin: string
  ) => void;
  onResetDemoData: () => void;
  onPreviewDoc: (doc: UploadedDocMeta, ownerName: string) => void;
  onNotify: (message: string, type: 'success' | 'error') => void;
}

type FilterValue = 'Semua' | VerificationStatus;

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  adminPassword,
  includeWhatsappButton,
  records,
  onUpdateStatus,
  onResetDemoData,
  onPreviewDoc,
  onNotify,
}) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [filter, setFilter] = useState<FilterValue>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectTarget, setRejectTarget] = useState<SubmissionRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const stats = useMemo(() => {
    const counts = { total: records.length, menunggu: 0, disetujui: 0, ditolak: 0 };
    for (const r of records) {
      if (r.status === 'Disetujui') counts.disetujui += 1;
      else if (r.status === 'Ditolak') counts.ditolak += 1;
      else counts.menunggu += 1;
    }
    return counts;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((row) => {
      const matchStatus = filter === 'Semua' || row.status === filter;
      const matchQuery =
        !q ||
        row.namaLengkap.toLowerCase().includes(q) ||
        row.nisn.toLowerCase().includes(q) ||
        row.idPengajuan.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [records, filter, searchQuery]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === adminPassword) {
      setIsLoggedIn(true);
      setLoginError('');
      setPasswordInput('');
      onNotify('Berhasil masuk ke Dashboard Admin.', 'success');
    } else {
      setLoginError('Password admin tidak sesuai.');
    }
  };

  const handleApprove = (row: SubmissionRecord) => {
    onUpdateStatus(
      row.idPengajuan,
      'Disetujui',
      'Berkas telah diverifikasi dan dinyatakan lengkap.'
    );
    onNotify(`${row.idPengajuan} (${row.namaLengkap}) disetujui.`, 'success');
  };

  const handleOpenReject = (row: SubmissionRecord) => {
    setRejectTarget(row);
    setRejectReason(row.status === 'Ditolak' ? row.catatanAdmin : '');
    setRejectError('');
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectError('Alasan penolakan wajib diisi.');
      return;
    }
    onUpdateStatus(rejectTarget.idPengajuan, 'Ditolak', trimmed);
    onNotify(`${rejectTarget.idPengajuan} ditolak beserta catatan admin.`, 'success');
    setRejectTarget(null);
    setRejectReason('');
    setRejectError('');
  };

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="w-10 h-10 rounded-lg bg-[#EAF2F4] text-[#0F4C5C] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Masuk Dashboard Admin</h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Akses terproteksi password untuk memeriksa, menyetujui, atau menolak berkas pendaftar.
          </p>

          {loginError && (
            <div className="mt-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="sim-admin-pass"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password Admin
              </label>
              <input
                id="sim-admin-pass"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Masukkan password admin..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
              />
              <p className="mt-2 text-xs text-slate-500">
                Password simulasi saat ini:{' '}
                <span className="font-mono font-medium text-slate-700">{adminPassword}</span>{' '}
                (bisa diubah di tab Kode &amp; Deploy).
              </p>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors"
            >
              Masuk Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filterOptions: { value: FilterValue; count: number }[] = [
    { value: 'Semua', count: stats.total },
    { value: 'Menunggu', count: stats.menunggu },
    { value: 'Disetujui', count: stats.disetujui },
    { value: 'Ditolak', count: stats.ditolak },
  ];

  const docKeys: DocKey[] = ['ijazah', 'kk', 'akta', 'lain'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Verifikasi Berkas
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulasi langsung struktur tabel Google Sheets (11 kolom) beserta aksi verifikasi admin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Contoh
          </button>
          <button
            type="button"
            onClick={() => setIsLoggedIn(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Pengajuan</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-amber-700">Menunggu</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {stats.menunggu}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-emerald-700">Disetujui</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {stats.disetujui}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-red-700">Ditolak</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-red-700">
            {stats.ditolak}
          </p>
        </div>
      </div>

      {/* Toolbar Filter & Pencarian */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === opt.value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.value}{' '}
              <span className="font-mono tabular-nums text-slate-400 ml-0.5">
                {opt.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, NISN/NIK, ID..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20 focus:border-[#0F4C5C]"
          />
        </div>
      </div>

      {/* Tabel Data Pendaftar */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">ID Pengajuan</th>
                <th className="py-3 px-4 whitespace-nowrap">Pendaftar</th>
                <th className="py-3 px-4 whitespace-nowrap">Lihat Berkas</th>
                <th className="py-3 px-4 whitespace-nowrap">Status &amp; Catatan</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredRecords.map((row) => (
                <tr key={row.idPengajuan} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {row.idPengajuan}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {row.timestamp}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 min-w-[200px]">
                    <div className="font-semibold text-slate-900">{row.namaLengkap}</div>
                    <div className="mt-0.5 text-xs font-mono text-slate-500 tabular-nums">
                      NISN/NIK: {row.nisn}
                    </div>
                    <div className="text-xs font-mono text-slate-500 tabular-nums">
                      WA: {row.noWa}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 min-w-[220px]">
                    <div className="flex flex-wrap gap-1.5">
                      {docKeys.map((key) => {
                        const doc = row.files[key];
                        if (!doc) return null;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => onPreviewDoc(doc, row.namaLengkap)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                          >
                            {key === 'lain' ? 'Lainnya' : DOC_LABELS[key] === 'Akta Kelahiran' ? 'Akta' : DOC_LABELS[key]}
                            <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 max-w-xs min-w-[200px]">
                    <StatusIndicator status={row.status} />
                    {row.catatanAdmin && (
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {row.catatanAdmin}
                      </p>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right min-w-[220px]">
                    <div className="flex items-center justify-end flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApprove(row)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReject(row)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap"
                      >
                        Tolak
                      </button>
                      {includeWhatsappButton && (
                        <a
                          href={buildWhatsappUrl(row)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Kirim WA
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredRecords.length === 0 && (
          <div className="py-12 px-4 text-center text-sm text-slate-500">
            Tidak ada data pengajuan yang sesuai dengan filter atau kata kunci pencarian.
          </div>
        )}
      </div>

      {/* Modal Tolak */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Alasan penolakan berkas"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-slate-900">Tolak Berkas Pengajuan</h2>
            <p className="mt-1 text-sm text-slate-600">
              Tuliskan alasan penolakan agar pendaftar mengetahui bagian yang perlu diperbaiki.
            </p>
            <p className="mt-2 text-xs font-mono text-slate-500">
              {rejectTarget.idPengajuan} · {rejectTarget.namaLengkap}
            </p>

            <div className="mt-4">
              <label
                htmlFor="sim-reject-reason"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Catatan Admin / Alasan Penolakan <span className="text-red-600">*</span>
              </label>
              <textarea
                id="sim-reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError('');
                }}
                placeholder="Contoh: Scan KK buram dan nomor KK terpotong. Mohon unggah ulang."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
              {rejectError && (
                <p className="mt-1.5 text-xs font-medium text-red-700">{rejectError}</p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
