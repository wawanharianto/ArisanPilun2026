/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      id="reset-confirm-modal"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-slate-900 border border-red-500/30 rounded-2xl shadow-2xl shadow-red-500/5 overflow-hidden flex flex-col p-6 space-y-6 animate-scale-up">
        
        {/* Header with warning icon */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 text-red-500">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-display font-bold text-white tracking-wide">
                Konfirmasi Reset Undian
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5 uppercase tracking-wider">
                Tindakan Destruktif
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-all cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Description */}
        <div className="space-y-3">
          <p className="text-sm text-slate-300 leading-relaxed">
            Apakah Anda yakin ingin menghapus <strong className="text-red-400">seluruh hasil undian dan progres arisan</strong> saat ini?
          </p>
          <p className="text-xs text-slate-400 bg-slate-950/40 p-3 rounded-lg border border-slate-800 leading-relaxed">
            Sistem akan menghapus progres nomor urut peserta (Tahap 1), progres negara rekanan (Tahap 2), serta riwayat waktu undian yang tersimpan di memori local storage browser Anda. Daftar nama peserta dan negara awal Anda tetap akan dipertahankan.
          </p>
        </div>

        {/* Actions Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-display font-semibold text-sm rounded-xl border border-slate-700 transition-all cursor-pointer text-center"
          >
            Batal
          </button>
          
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-display font-bold text-sm rounded-xl shadow-lg shadow-red-500/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Ya, Reset Sekarang
          </button>
        </div>

      </div>
    </div>
  );
};
