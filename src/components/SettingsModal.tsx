/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Save, AlertCircle, Sparkles, Plus, Trash2 } from 'lucide-react';
import { Participant, DEFAULT_PARTICIPANTS, DEFAULT_COUNTRIES } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentParticipants: Participant[];
  currentCountries: string[];
  onSave: (participants: string[], countries: string[]) => void;
  isDrawInProgress: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentParticipants,
  currentCountries,
  onSave,
  isDrawInProgress,
}) => {
  const [participants, setParticipants] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setParticipants(currentParticipants.map(p => p.name));
      setCountries(currentCountries);
      setError(null);
      setShowResetConfirm(false);
    }
  }, [isOpen, currentParticipants, currentCountries]);

  if (!isOpen) return null;

  const handleSave = () => {
    // Trim and filter empty items
    const cleanParticipants = participants.map(p => p.trim()).filter(p => p.length > 0);
    const cleanCountries = countries.map(c => c.trim()).filter(c => c.length > 0);

    if (cleanParticipants.length !== 8) {
      setError('Jumlah peserta harus tepat 8 orang!');
      return;
    }

    if (cleanCountries.length !== 8) {
      setError('Jumlah negara harus tepat 8 negara!');
      return;
    }

    // Check for duplicates
    const uniqueParticipants = new Set(cleanParticipants);
    if (uniqueParticipants.size !== 8) {
      setError('Nama peserta tidak boleh ada yang sama (duplikat)!');
      return;
    }

    const uniqueCountries = new Set(cleanCountries);
    if (uniqueCountries.size !== 8) {
      setError('Nama negara tidak boleh ada yang sama (duplikat)!');
      return;
    }

    onSave(cleanParticipants, cleanCountries);
    onClose();
  };

  const handleResetToDefault = () => {
    setShowResetConfirm(true);
  };

  const handleParticipantChange = (index: number, value: string) => {
    const updated = [...participants];
    updated[index] = value;
    setParticipants(updated);
  };

  const handleCountryChange = (index: number, value: string) => {
    const updated = [...countries];
    updated[index] = value;
    setCountries(updated);
  };

  return (
    <div id="settings-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-4xl bg-slate-900/95 border border-amber-500/30 rounded-2xl shadow-2xl shadow-amber-500/5 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/80">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-display font-bold text-white tracking-wide">
              Pengaturan Peserta & Negara
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-all"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {isDrawInProgress && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm rounded-xl flex gap-3 items-start">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <p className="font-semibold">Undian Sedang Berjalan!</p>
                <p className="text-xs text-amber-400/80 mt-0.5">
                  Mengubah daftar peserta atau negara sekarang akan mereset progress undian yang sudah berjalan.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-500/15 border border-red-500/30 text-red-400 text-sm rounded-xl flex gap-3 items-center">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Column 1: Participants */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-display font-semibold text-amber-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs border border-amber-500/20">
                    8
                  </span>
                  Daftar Peserta Arisan
                </h3>
                <span className="text-xs text-slate-400">Total: {participants.length} / 8</span>
              </div>
              <div className="space-y-2 bg-slate-950/50 p-4 rounded-xl border border-slate-800 max-h-[350px] overflow-y-auto">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={`p-${idx}`} className="flex items-center gap-3">
                    <span className="text-sm font-mono text-amber-500/60 w-5 text-right">{idx + 1}.</span>
                    <input
                      type="text"
                      id={`input-p-${idx}`}
                      value={participants[idx] || ''}
                      onChange={(e) => handleParticipantChange(idx, e.target.value)}
                      placeholder={`Nama Peserta ${idx + 1}`}
                      className="flex-1 bg-slate-900 border border-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-lg px-3 py-1.5 text-sm text-white placeholder-slate-500 transition-all"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Countries */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-display font-semibold text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-xs border border-emerald-500/20">
                    8
                  </span>
                  Daftar Negara (8 Besar)
                </h3>
                <span className="text-xs text-slate-400">Total: {countries.length} / 8</span>
              </div>
              <div className="space-y-2 bg-slate-950/50 p-4 rounded-xl border border-slate-800 max-h-[350px] overflow-y-auto">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={`c-${idx}`} className="flex items-center gap-3">
                    <span className="text-sm font-mono text-emerald-500/60 w-5 text-right">{idx + 1}.</span>
                    <input
                      type="text"
                      id={`input-c-${idx}`}
                      value={countries[idx] || ''}
                      onChange={(e) => handleCountryChange(idx, e.target.value)}
                      placeholder={`Nama Negara ${idx + 1}`}
                      className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-1.5 text-sm text-white placeholder-slate-500 transition-all"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-950/90 flex flex-col sm:flex-row justify-between gap-3 items-center">
          <button
            type="button"
            id="btn-reset-settings"
            onClick={handleResetToDefault}
            className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-sm rounded-xl flex items-center justify-center gap-2 border border-slate-700 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Kembalikan Default
          </button>
          
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button
              type="button"
              id="btn-cancel-settings"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 font-medium text-sm rounded-xl border border-slate-800 transition-all cursor-pointer text-center"
            >
              Batal
            </button>
            <button
              type="button"
              id="btn-save-settings"
              onClick={handleSave}
              className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-semibold text-sm rounded-xl shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan & Terapkan
            </button>
          </div>
        </div>

        {/* ABSOLUTE CONFIRM RESET DEFAULT OVERLAY */}
        {showResetConfirm && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md bg-slate-900 border border-amber-500/30 rounded-2xl p-6 space-y-4 shadow-2xl animate-scale-up text-left">
              <div className="flex items-center gap-2.5 text-amber-500">
                <AlertCircle className="w-6 h-6 animate-pulse" />
                <h4 className="text-base font-display font-bold text-white">Kembalikan Pengaturan Awal?</h4>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Apakah Anda yakin ingin mengembalikan daftar peserta dan negara ke konfigurasi default (bawaan)? Perubahan saat ini tidak akan disimpan.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  id="btn-cancel-reset-confirm"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  id="btn-approve-reset-confirm"
                  onClick={() => {
                    setParticipants([...DEFAULT_PARTICIPANTS]);
                    setCountries([...DEFAULT_COUNTRIES]);
                    setError(null);
                    setShowResetConfirm(false);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-all cursor-pointer"
                >
                  Ya, Kembalikan Default
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
