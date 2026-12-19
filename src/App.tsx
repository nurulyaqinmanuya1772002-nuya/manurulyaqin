import { useEffect, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { GasCodeHubView } from './components/GasCodeHubView';
import { StatusCheckView } from './components/StatusCheckView';
import { UploadFormView } from './components/UploadFormView';
import { INITIAL_SUBMISSIONS } from './data/mockSubmissions';
import type {
  ActiveTab,
  GasConfig,
  SubmissionRecord,
  UploadedDocMeta,
  VerificationStatus,
} from './types/portal';

const STORAGE_RECORDS_KEY = 'arsipberkas_demo_records_v1';
const STORAGE_CONFIG_KEY = 'arsipberkas_gas_config_v1';

const DEFAULT_CONFIG: GasConfig = {
  folderId: 'MASUKKAN_FOLDER_ID_GOOGLE_DRIVE_ANDA',
  namaSheet: 'Data_Pendaftar',
  passwordAdmin: 'admin123',
  namaPortal: 'ArsipBerkas',
  namaInstansi: 'Panitia Pendaftaran & Administrasi',
  autoShareDrive: true,
  includeWhatsappButton: true,
};

function loadInitialRecords(): SubmissionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_RECORDS_KEY);
    if (!raw) return INITIAL_SUBMISSIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Abaikan error parsing storage
  }
  return INITIAL_SUBMISSIONS;
}

function loadInitialConfig(): GasConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('upload');
  const [records, setRecords] = useState<SubmissionRecord[]>(loadInitialRecords);
  const [config, setConfig] = useState<GasConfig>(loadInitialConfig);
  const [statusLookupQuery, setStatusLookupQuery] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{
    doc: UploadedDocMeta;
    ownerName: string;
  } | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(records));
    } catch {
      // Abaikan jika kuota localStorage penuh akibat lampiran file besar di simulasi
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Abaikan error storage
    }
  }, [config]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSubmitSuccess = (newRecord: SubmissionRecord) => {
    setRecords((prev) => [newRecord, ...prev]);
  };

  const handleCheckStatusJump = (idPengajuan: string) => {
    setStatusLookupQuery(idPengajuan);
    setActiveTab('status');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateStatus = (
    idPengajuan: string,
    status: VerificationStatus,
    catatanAdmin: string
  ) => {
    setRecords((prev) =>
      prev.map((row) =>
        row.idPengajuan === idPengajuan ? { ...row, status, catatanAdmin } : row
      )
    );
  };

  const handleResetDemoData = () => {
    setRecords(INITIAL_SUBMISSIONS);
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(INITIAL_SUBMISSIONS));
    } catch {
      // Abaikan
    }
    showToast('Data simulasi dikembalikan ke contoh awal.', 'success');
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'upload', label: 'Upload Berkas' },
    { id: 'status', label: 'Cek Status' },
    { id: 'admin', label: 'Dashboard Admin' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f9] text-slate-900">
      {/* Header 3-Zona */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {config.namaPortal.trim() || 'ArsipBerkas'}
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Navigasi utama"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#0F4C5C] text-[#0F4C5C]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'code'
                ? 'bg-[#0B3945] text-white'
                : 'bg-[#0F4C5C] text-white hover:bg-[#0B3945]'
            }`}
          >
            Kode &amp; Deploy
          </button>
        </div>

        {/* Navigasi Mobile */}
        <div className="md:hidden border-t border-slate-100 bg-white px-4 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#0F4C5C] text-[#0F4C5C]'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'upload' && (
          <UploadFormView
            institutionName={config.namaInstansi}
            existingRecords={records}
            onSubmitSuccess={handleSubmitSuccess}
            onCheckStatus={handleCheckStatusJump}
            onNotify={showToast}
          />
        )}

        {activeTab === 'status' && (
          <StatusCheckView
            records={records}
            initialQuery={statusLookupQuery}
            onPreviewDoc={(doc, ownerName) => setPreviewDoc({ doc, ownerName })}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboardView
            adminPassword={config.passwordAdmin}
            includeWhatsappButton={config.includeWhatsappButton}
            records={records}
            onUpdateStatus={handleUpdateStatus}
            onResetDemoData={handleResetDemoData}
            onPreviewDoc={(doc, ownerName) => setPreviewDoc({ doc, ownerName })}
            onNotify={showToast}
          />
        )}

        {activeTab === 'code' && (
          <GasCodeHubView
            config={config}
            onChangeConfig={setConfig}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Pratinjau interaktif tersimpan di browser · Unduh <span className="font-mono text-slate-700">Code.gs</span> &amp; <span className="font-mono text-slate-700">Index.html</span> untuk Google Sheets &amp; Drive
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className="font-semibold text-[#0F4C5C] hover:underline whitespace-nowrap"
          >
            Buka Panduan Deploy
          </button>
        </div>
      </footer>

      {/* Modal Pratinjau Dokumen */}
      <DocumentPreviewModal
        doc={previewDoc?.doc || null}
        ownerName={previewDoc?.ownerName || ''}
        onClose={() => setPreviewDoc(null)}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
