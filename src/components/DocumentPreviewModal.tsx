import React from 'react';
import { FileText, X } from 'lucide-react';
import type { UploadedDocMeta } from '../types/portal';
import { formatFileSize } from '../utils/helpers';

interface DocumentPreviewModalProps {
  doc: UploadedDocMeta | null;
  ownerName: string;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  doc,
  ownerName,
  onClose,
}) => {
  if (!doc) return null;

  const isPdf = doc.mimeType === 'application/pdf' && doc.previewUrl.startsWith('data:application/pdf');
  const isImage =
    doc.previewUrl.startsWith('data:image/') ||
    doc.previewUrl.startsWith('http');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau dokumen ${doc.fileName}`}
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">{doc.fileName}</h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {ownerName} · {formatFileSize(doc.sizeBytes)} · {doc.mimeType}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex items-center justify-center min-h-[320px]">
          {isPdf ? (
            <iframe
              src={doc.previewUrl}
              title={doc.fileName}
              className="w-full h-[65vh] rounded-lg border border-slate-200 bg-white"
            />
          ) : isImage ? (
            <img
              src={doc.previewUrl}
              alt={`Pratinjau ${doc.fileName}`}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[65vh] rounded-lg border border-slate-200 bg-white object-contain"
            />
          ) : (
            <div className="text-center py-10 px-6 bg-white border border-slate-200 rounded-lg">
              <FileText className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-900">Pratinjau tidak tersedia</p>
              <p className="mt-1 text-xs text-slate-500">
                Pada versi Google Apps Script, file ini langsung dibuka di Google Drive pada tab baru.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
