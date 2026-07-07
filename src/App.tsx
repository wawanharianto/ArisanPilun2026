/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Users,
  Settings,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  RefreshCw,
  Sparkles,
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  Flame,
  CheckCircle2,
  ListOrdered,
  MapPin,
  Clock,
  HelpCircle
} from 'lucide-react';
import { Participant, DrawState, DEFAULT_PARTICIPANTS, DEFAULT_COUNTRIES, COUNTRY_FLAGS } from './types';
import { audio } from './utils/AudioEngine';
import { Confetti } from './components/Confetti';
import { SettingsModal } from './components/SettingsModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { SlotMachine } from './components/SlotMachine';
import { exportToPng } from './utils/Exporter';

export default function App() {
  // App states
  const [state, setState] = useState<DrawState>(() => {
    // Load from local storage if available
    const saved = localStorage.getItem('arisan_piala_dunia_state_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed;
      } catch (e) {
        console.error("Error parsing saved state, resetting...", e);
      }
    }
    
    // Default initial state
    return {
      participants: DEFAULT_PARTICIPANTS.map((name, idx) => ({
        id: `p-${idx}`,
        name,
        orderNumber: null,
        assignedCountry: null
      })),
      initialCountries: [...DEFAULT_COUNTRIES],
      remainingCountries: [...DEFAULT_COUNTRIES],
      remainingOrderNumbers: [1, 2, 3, 4, 5, 6, 7, 8],
      currentPhase1Index: 0,
      currentStep: 0,
      stage: 'setup',
      isDarkMode: true
    };
  });

  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  
  // Shuffling/rolling animation flags
  const [isRollingStage1, setIsRollingStage1] = useState(false);
  const [pendingOrderNumber, setPendingOrderNumber] = useState<number | null>(null);
  const [isShufflingStage1, setIsShufflingStage1] = useState(false);
  const [isRollingStage2, setIsRollingStage2] = useState(false);
  const [pendingCountry, setPendingCountry] = useState<string | null>(null);
  const [isStepDrawn, setIsStepDrawn] = useState(false);

  // First drawer randomizer states
  const [isRollingFirstDrawer, setIsRollingFirstDrawer] = useState(false);
  const [pendingFirstDrawer, setPendingFirstDrawer] = useState<string | null>(null);
  const [firstDrawerCompleted, setFirstDrawerCompleted] = useState(false);
  const [randomizedQueue, setRandomizedQueue] = useState<Participant[]>([]);
  
  // Confetti trigger triggers
  const [confettiTrigger, setConfettiTrigger] = useState(false);

  // Sync state with local storage on any change
  useEffect(() => {
    localStorage.setItem('arisan_piala_dunia_state_v1', JSON.stringify(state));
  }, [state]);

  // Sync audio mute state
  useEffect(() => {
    audio.setMuted(isMuted);
  }, [isMuted]);

  // Sync theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.isDarkMode]);

  // Listen to fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Play click sound
  const playClick = () => {
    audio.playClick();
  };

  // Toggle Mute
  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Gagal masuk ke mode fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  // Toggle Theme
  const toggleTheme = () => {
    playClick();
    setState(prev => ({
      ...prev,
      isDarkMode: !prev.isDarkMode
    }));
  };

  // Stage 1 Preparation: Determine who goes first
  const startFirstDrawerSelection = () => {
    playClick();
    setFirstDrawerCompleted(false);
    setPendingFirstDrawer(null);
    setIsRollingFirstDrawer(false);
    setRandomizedQueue([]);
    setState(prev => ({
      ...prev,
      stage: 'first_drawer_selection',
      participants: prev.participants.map(p => ({
        ...p,
        orderNumber: null,
        assignedCountry: null
      }))
    }));
  };

  const handleAcakFirstDrawer = () => {
    if (isRollingFirstDrawer || firstDrawerCompleted) return;
    playClick();

    const names = state.participants.map(p => p.name);
    const randomIndex = Math.floor(Math.random() * names.length);
    const selectedName = names[randomIndex];

    setPendingFirstDrawer(selectedName);
    setIsRollingFirstDrawer(true);
  };

  const handleFirstDrawerComplete = () => {
    if (pendingFirstDrawer === null) return;
    setFirstDrawerCompleted(true);
    setIsRollingFirstDrawer(false);

    // Generate full randomized sequence starting with the selected first drawer, and fully shuffle the rest
    const selectedName = pendingFirstDrawer;
    const selectedParticipant = state.participants.find(p => p.name === selectedName);
    if (selectedParticipant) {
      const others = state.participants.filter(p => p.name !== selectedName);
      
      // Robust Fisher-Yates shuffle to ensure perfect random distribution for all remaining participants
      const shuffledOthers = [...others];
      for (let i = shuffledOthers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = shuffledOthers[i];
        shuffledOthers[i] = shuffledOthers[j];
        shuffledOthers[j] = temp;
      }
      
      const fullQueue = [selectedParticipant, ...shuffledOthers];
      setRandomizedQueue(fullQueue);
    }
  };

  const transitionToPhase1Drawing = () => {
    if (randomizedQueue.length === 0) return;
    playClick();

    setState(prev => ({
      ...prev,
      participants: randomizedQueue,
      stage: 'phase1_drawing',
      currentPhase1Index: 0,
      remainingOrderNumbers: [1, 2, 3, 4, 5, 6, 7, 8]
    }));

    setIsStepDrawn(false);
    setPendingFirstDrawer(null);
    setFirstDrawerCompleted(false);
  };

  const handleAcakNomorUrut = () => {
    if (isRollingStage1 || state.remainingOrderNumbers.length === 0) return;
    playClick();

    const available = state.remainingOrderNumbers;
    const randomIndex = Math.floor(Math.random() * available.length);
    const selectedNumber = available[randomIndex];

    setPendingOrderNumber(selectedNumber);
    setIsRollingStage1(true);
    setIsStepDrawn(false);
  };

  const handleSlotMachinePhase1Complete = () => {
    if (pendingOrderNumber === null) return;

    setState(prev => {
      const activeP = prev.participants[prev.currentPhase1Index];
      if (!activeP) return prev;

      const updatedParticipants = prev.participants.map((p, idx) => {
         if (idx === prev.currentPhase1Index) {
           return {
             ...p,
             orderNumber: pendingOrderNumber
           };
         }
         return p;
      });

      const updatedRemainingNumbers = prev.remainingOrderNumbers.filter(n => n !== pendingOrderNumber);
      const isLast = prev.currentPhase1Index === 7;

      return {
        ...prev,
        participants: updatedParticipants,
        remainingOrderNumbers: updatedRemainingNumbers,
        stage: isLast ? 'phase1_done' : prev.stage
      };
    });

    setIsRollingStage1(false);
    setPendingOrderNumber(null);
    setIsStepDrawn(true);

    if (state.currentPhase1Index === 7) {
      setConfettiTrigger(true);
    }
  };

  const handleNextPhase1Participant = () => {
    playClick();
    if (state.currentPhase1Index < 7) {
      setState(prev => ({
        ...prev,
        currentPhase1Index: prev.currentPhase1Index + 1
      }));
      setIsStepDrawn(false);
    }
  };

  const transitionToPhase2 = () => {
    playClick();
    setState(prev => ({
      ...prev,
      stage: 'phase2_drawing',
      currentStep: 0,
      remainingCountries: [...prev.initialCountries]
    }));
    setIsStepDrawn(false);
  };

  // Stage 2: Drawing a Country for the current participant
  const handleAcakNegara = () => {
    if (isRollingStage2 || state.remainingCountries.length === 0) return;
    playClick();

    // 1. Select the country to land on immediately
    const countries = state.remainingCountries;
    const randomIndex = Math.floor(Math.random() * countries.length);
    const selectedCountry = countries[randomIndex];

    setPendingCountry(selectedCountry);
    setIsRollingStage2(true);
    setIsStepDrawn(false);
  };

  // Triggered when Slot Machine finishes rolling
  const handleSlotMachineComplete = () => {
    if (!pendingCountry) return;

    // Apply country to participant and update remaining list
    setState(prev => {
      const activeParticipant = getParticipantByOrder(prev.currentStep + 1, prev.participants);
      if (!activeParticipant) return prev;

      const updatedParticipants = prev.participants.map(p => {
        if (p.id === activeParticipant.id) {
          return {
            ...p,
            assignedCountry: pendingCountry,
            drawTimestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          };
        }
        return p;
      });

      const updatedRemaining = prev.remainingCountries.filter(c => c !== pendingCountry);

      return {
        ...prev,
        participants: updatedParticipants,
        remainingCountries: updatedRemaining
      };
    });

    setIsRollingStage2(false);
    setPendingCountry(null);
    setIsStepDrawn(true);
    
    // If it's the absolute final participant, finish!
    if (state.currentStep === 7) {
      setConfettiTrigger(true);
      setState(prev => ({
        ...prev,
        stage: 'phase2_done'
      }));
    }
  };

  const handleNextParticipant = () => {
    playClick();
    if (state.currentStep < 7) {
      setState(prev => ({
        ...prev,
        currentStep: prev.currentStep + 1
      }));
      setIsStepDrawn(false);
    }
  };

  // Save Settings Modal Handler
  const handleSaveSettings = (newParticipants: string[], newCountries: string[]) => {
    playClick();
    setState(prev => {
      const updatedParticipants = newParticipants.map((name, idx) => {
        // Find existing to preserve ID or make a new one
        const existing = prev.participants[idx];
        return {
          id: existing ? existing.id : `p-${idx}`,
          name,
          orderNumber: null, // Reset draw progress on settings save
          assignedCountry: null
        };
      });

      return {
        ...prev,
        participants: updatedParticipants,
        initialCountries: [...newCountries],
        remainingCountries: [...newCountries],
        remainingOrderNumbers: [1, 2, 3, 4, 5, 6, 7, 8],
        currentPhase1Index: 0,
        currentStep: 0,
        stage: 'setup'
      };
    });
    setIsStepDrawn(false);
  };

  // Reset Application State
  const handleReset = () => {
    playClick();
    setIsResetConfirmOpen(true);
  };

  const handleConfirmReset = () => {
    playClick();
    setState(prev => {
      return {
        ...prev,
        participants: prev.participants.map(p => {
          const { drawTimestamp, ...rest } = p;
          return {
            ...rest,
            orderNumber: null,
            assignedCountry: null
          };
        }),
        remainingCountries: [...prev.initialCountries],
        remainingOrderNumbers: [1, 2, 3, 4, 5, 6, 7, 8],
        currentPhase1Index: 0,
        currentStep: 0,
        stage: 'setup'
      };
    });
    setIsStepDrawn(false);
    localStorage.removeItem('arisan_piala_dunia_state_v1');
    setIsResetConfirmOpen(false);
  };

  // Helper functions to inspect state
  const getParticipantByOrder = (orderNum: number, list: Participant[]): Participant | undefined => {
    return list.find(p => p.orderNumber === orderNum);
  };

  const sortedParticipantsByOrder = () => {
    return [...state.participants].sort((a, b) => {
      const aNum = a.orderNumber !== null ? a.orderNumber : 999;
      const bNum = b.orderNumber !== null ? b.orderNumber : 999;
      return aNum - bNum;
    });
  };

  // Get current active drawing participant details
  const activeParticipant = getParticipantByOrder(state.currentStep + 1, state.participants);

  // Trigger downloads
  const handleDownloadPng = () => {
    playClick();
    exportToPng(state.participants, state.initialCountries, COUNTRY_FLAGS);
  };

  const handlePrintPdf = () => {
    playClick();
    window.print();
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 select-none ${state.isDarkMode ? 'bg-[#030712] text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* 1. Global Custom Media Print Injector & Embedded Styling */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body, html {
            background: #ffffff !important;
            color: #000000 !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          #print-area {
            display: block !important;
            width: 100% !important;
            max-width: 800px !important;
            margin: 0 auto !important;
            padding: 30px !important;
            border: 4px double #d97706 !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: sans-serif !important;
          }
          /* Hide everything else */
          #dashboard-main, #settings-modal, .confetti-canvas, button, header, .no-print {
            display: none !important;
          }
        }
      `}} />

      {/* Confetti canvas triggers */}
      <Confetti trigger={confettiTrigger} onComplete={() => setConfettiTrigger(false)} />

      {/* STADIUM BACKGROUND OVERLAYS (Dark Blue / White themes) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden opacity-15 dark:opacity-25">
        {/* Synthetic Stadium Field Lines and Glows */}
        <div className="absolute -top-[10%] left-1/2 -translate-x-1/2 w-[120%] aspect-square rounded-full border border-amber-500/10 dark:border-amber-500/5 bg-radial-gradient from-amber-500/5 to-transparent" />
        <div className="absolute top-[40%] left-1/2 -translate-x-1/2 w-[80%] aspect-video rounded-full border border-emerald-500/10 dark:border-emerald-500/5 bg-radial-gradient from-emerald-500/5 to-transparent" />
      </div>

      {/* MAIN CONTAINER */}
      <div id="dashboard-main" className="relative z-10 max-w-7xl mx-auto px-4 py-6 md:py-8 flex flex-col min-h-screen">
        
        {/* HEADER BAR */}
        <header className="flex flex-col sm:flex-row justify-between items-center gap-4 pb-6 mb-6 border-b border-slate-200/80 dark:border-slate-800/80">
          
          {/* Logo and Titles */}
          <div className="flex items-center gap-3">
            <div className="relative p-3 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl shadow-lg shadow-amber-500/10">
              <Trophy className="w-6 h-6 text-slate-950 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-display font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-600 dark:from-amber-400 dark:via-yellow-300 dark:to-yellow-100 uppercase">
                Arisan Negara 8 Besar
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                <span>Piala Dunia 2026</span>
                <span>•</span>
                <span className="text-emerald-500 font-semibold uppercase tracking-wider">OFFICIAL DRAW</span>
              </div>
            </div>
          </div>

          {/* Action Tools */}
          <div className="flex flex-wrap justify-center items-center gap-2">
            
            {/* Audio Toggle */}
            <button
              onClick={toggleMute}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isMuted
                  ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              title={isMuted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl transition-all cursor-pointer"
              title={state.isDarkMode ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            >
              {state.isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl transition-all cursor-pointer"
              title="Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>

            {/* Settings button */}
            <button
              id="btn-settings"
              onClick={() => { playClick(); setIsSettingsOpen(true); }}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-sm font-medium"
              title="Pengaturan Peserta & Negara"
            >
              <Settings className="w-5 h-5" />
              <span className="hidden md:inline">Pengaturan</span>
            </button>

            {/* Global Reset */}
            <button
              id="btn-global-reset"
              onClick={handleReset}
              className="p-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-500 dark:text-red-400 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-sm font-medium"
              title="Reset Semua Data"
            >
              <RefreshCw className="w-5 h-5" />
              <span className="hidden md:inline">Reset</span>
            </button>

          </div>
        </header>

        {/* MAIN BODY GRID */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 items-start">
          
          {/* LEFT PANEL (8 cols in desktop) - Active Game State */}
          <section className="lg:col-span-7 xl:col-span-8 space-y-6">

            {/* ================= STAGE 1: SETUP/DRAW UNRESOLVED ================= */}
            {state.stage === 'setup' && (
              <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 text-center space-y-6 shadow-xl animate-scale-up">
                
                <div className="max-w-md mx-auto space-y-4">
                  <div className="relative mx-auto w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center border border-amber-500/20">
                    <ListOrdered className="w-10 h-10 text-amber-500" />
                    <span className="absolute -top-1 -right-1 w-6 h-6 bg-amber-500 text-slate-950 rounded-full font-bold text-xs flex items-center justify-center border-2 border-slate-950">
                      1
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-xl md:text-2xl font-display font-bold text-slate-900 dark:text-white">
                      Tahap 1: Acak Nomor Peserta
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Sebelum melakukan pengundian negara, kita harus mengacak nomor urut peserta terlebih dahulu secara satu per satu menggunakan spinner undian. Setiap peserta akan mendapatkan nomor urut unik 1 sampai 8.
                    </p>
                  </div>
                </div>

                <div className="py-8">
                  <button
                    id="btn-mulai-tahap-1"
                    onClick={startFirstDrawerSelection}
                    className="group relative px-8 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-display font-extrabold text-base md:text-lg rounded-2xl shadow-xl shadow-amber-500/10 hover:shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3 mx-auto cursor-pointer"
                  >
                    <span>🚀 Mulai Acak Urutan Giliran Peserta</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

                {/* Current Participant list preview */}
                <div className="bg-slate-950/20 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-left">
                  <h3 className="text-xs uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400 mb-2 font-bold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Daftar Urutan Awal Peserta ({state.participants.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700 dark:text-slate-300">
                    {state.participants.map((p, idx) => (
                      <div key={p.id} className="flex items-center gap-2 px-2 py-1 bg-slate-900/5 dark:bg-slate-900/45 rounded border border-slate-200/50 dark:border-slate-800/60">
                        <span className="text-slate-400 font-mono text-xs">{idx + 1}.</span>
                        <span className="font-medium">{p.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* ================= STAGE 0.5: FIRST DRAWER SELECTION ================= */}
            {state.stage === 'first_drawer_selection' && (
              <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 text-center space-y-6 shadow-xl animate-scale-up">
                
                <div className="max-w-md mx-auto space-y-3">
                  <span className="px-2.5 py-1 text-xs uppercase font-mono bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full font-bold">
                    Tahap Persiapan: Acak Urutan Giliran Pengambil
                  </span>
                  
                  <h2 className="text-xl md:text-2xl font-display font-bold text-slate-900 dark:text-white">
                    Acak Urutan Giliran Pengambilan
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Putar rolet untuk menentukan Pengambil Pertama, sekaligus mengacak seluruh sisa urutan peserta lainnya secara otomatis dan adil!
                  </p>
                </div>

                {/* Slot Machine for selecting participant */}
                <div className="flex justify-center py-4">
                  <div className="w-full max-w-sm">
                    <SlotMachine
                      isRolling={isRollingFirstDrawer}
                      items={state.participants.map(p => p.name)}
                      targetItem={pendingFirstDrawer}
                      onComplete={handleFirstDrawerComplete}
                      flagMapping={{}}
                      type="participant"
                    />
                  </div>
                </div>

                {/* Full Randomized Queue display after rolling completed */}
                {firstDrawerCompleted && randomizedQueue.length > 0 && (
                  <div className="max-w-md mx-auto p-5 bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-xl space-y-4 text-left animate-scale-up">
                    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-display font-black text-sm uppercase tracking-wider">
                      <ListOrdered className="w-5 h-5 text-indigo-500 animate-bounce" />
                      <span>📋 Urutan Giliran Pengambil Terbentuk</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Berikut adalah urutan giliran pengambilan nomor undian yang telah diacak sepenuhnya, dimulai dari pengambil pertama hasil rolet:
                    </p>

                    <div className="grid grid-cols-1 gap-2.5 pt-1">
                      {randomizedQueue.map((p, idx) => {
                        const isFirst = idx === 0;
                        return (
                          <div
                            key={`queue-${p.id}`}
                            className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border transition-all ${
                              isFirst
                                ? 'bg-indigo-50/80 dark:bg-indigo-500/15 border-indigo-300 dark:border-indigo-500 text-indigo-900 dark:text-indigo-200 font-bold shadow-md shadow-indigo-500/5 scale-[1.02]'
                                : 'bg-slate-50/60 dark:bg-slate-900/45 border-slate-200/60 dark:border-slate-800/60 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-mono font-bold ${
                                isFirst
                                  ? 'bg-indigo-500 text-white'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}>
                                {idx + 1}
                              </span>
                              <span className="text-sm font-display">{p.name}</span>
                            </div>
                            {isFirst && (
                              <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 bg-indigo-500 text-white rounded">
                                PENGAMBIL KE-1 (ROLET)
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row justify-center items-center gap-4 py-2">
                  {!firstDrawerCompleted ? (
                    <button
                      id="btn-acak-pengambil-pertama"
                      onClick={handleAcakFirstDrawer}
                      disabled={isRollingFirstDrawer}
                      className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-display font-black uppercase text-base rounded-xl shadow-lg shadow-indigo-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                    >
                      <span>🎲 ACAK URUTAN GILIRAN PESERTA</span>
                    </button>
                  ) : (
                    <button
                      id="btn-lanjut-ke-tahap-1"
                      onClick={transitionToPhase1Drawing}
                      className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-display font-black uppercase text-base rounded-xl shadow-lg shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer animate-pulse"
                    >
                      <span>Mulai Pengundian Tahap 1 🚀</span>
                    </button>
                  )}

                  <button
                    onClick={() => { playClick(); setState(prev => ({ ...prev, stage: 'setup' })); }}
                    disabled={isRollingFirstDrawer}
                    className="w-full sm:w-auto px-6 py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-display font-bold uppercase text-xs rounded-xl transition-all cursor-pointer disabled:opacity-50"
                  >
                    Kembali
                  </button>
                </div>

              </div>
            )}

            {/* ================= STAGE 1 DRAWING: STEP BY STEP ================= */}
            {state.stage === 'phase1_drawing' && (
              <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl animate-scale-up">
                
                {/* Stage indicator and progress bar */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 text-xs uppercase font-mono bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-full font-bold">
                        Tahap 1: Pengundian Nomor Urut Peserta
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Progress: <span className="text-amber-500 font-bold">Peserta ke-{state.currentPhase1Index + 1} dari 8</span>
                    </div>
                  </div>

                  {/* High Quality Progress Bar */}
                  <div className="h-3 bg-slate-200 dark:bg-slate-950 rounded-full overflow-hidden border border-slate-300/30 dark:border-slate-800/50 p-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-yellow-500 rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(245,158,11,0.3)]"
                      style={{ width: `${((state.currentPhase1Index + (isStepDrawn ? 1 : 0)) / 8) * 100}%` }}
                    />
                  </div>
                </div>

                {/* CURRENT ACTIVE TURN BOX */}
                <div className="relative p-6 bg-slate-100 dark:bg-slate-950/60 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-inner flex flex-col md:flex-row justify-between items-center gap-6 overflow-hidden">
                  
                  <div className="absolute right-0 bottom-0 text-7xl font-display font-extrabold opacity-5 dark:opacity-10 text-slate-300 dark:text-slate-700 select-none pointer-events-none translate-y-6 translate-x-4">
                    #{state.currentPhase1Index + 1}
                  </div>

                  <div className="space-y-2 text-center md:text-left z-10">
                    <div className="text-xs uppercase font-mono tracking-widest text-amber-500 dark:text-amber-400 font-extrabold flex items-center justify-center md:justify-start gap-1.5">
                      <Flame className="w-4 h-4 text-amber-500" />
                      Ambil Nomor Urut
                    </div>
                    <div className="flex items-center justify-center md:justify-start gap-3">
                      <span className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-display font-black flex items-center justify-center text-lg shadow-md shadow-amber-500/10">
                        {state.currentPhase1Index + 1}
                      </span>
                      <h3 className="text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-wide">
                        {state.participants[state.currentPhase1Index]?.name}
                      </h3>
                    </div>
                  </div>

                  {/* Draw button or step success status */}
                  <div className="z-10 shrink-0 w-full md:w-auto text-center">
                    {!isStepDrawn && !isRollingStage1 && (
                      <button
                        id="btn-acak-nomor-urut"
                        onClick={handleAcakNomorUrut}
                        disabled={isRollingStage1}
                        className={`w-full md:w-auto px-8 py-3.5 bg-gradient-to-r ${
                          state.remainingOrderNumbers.length === 1
                            ? 'from-emerald-500 to-teal-500 text-white shadow-emerald-500/20'
                            : 'from-amber-500 to-amber-600 text-slate-950 shadow-amber-500/20'
                        } hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 animate-pulse font-display font-black uppercase text-base rounded-xl shadow-lg`}
                      >
                        {state.remainingOrderNumbers.length === 1 ? (
                          <span>🎁 AMBIL SISA NOMOR ({state.remainingOrderNumbers[0]})</span>
                        ) : (
                          <span>🎲 ACAK NOMOR URUT</span>
                        )}
                      </button>
                    )}

                    {isStepDrawn && (
                      <div className="space-y-3">
                        <div className="inline-flex items-center gap-1.5 text-xs text-amber-500 font-mono font-bold bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                          <CheckCircle2 className="w-4 h-4" />
                          NOMOR URUT BERHASIL DIPILIH!
                        </div>
                        {state.currentPhase1Index < 7 ? (
                          <button
                            id="btn-next-phase1-participant"
                            onClick={handleNextPhase1Participant}
                            className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-display font-bold rounded-xl shadow-lg shadow-amber-500/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <span>Peserta Berikutnya</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>

                {/* SLOT MACHINE AREA */}
                <SlotMachine
                  isRolling={isRollingStage1}
                  items={state.remainingOrderNumbers.map(String)}
                  targetItem={pendingOrderNumber ? String(pendingOrderNumber) : null}
                  onComplete={handleSlotMachinePhase1Complete}
                  flagMapping={{}}
                  type="number"
                />

                {/* SISA NOMOR (REMAINING NUMBERS BADGES) */}
                <div className="space-y-3 bg-slate-950/10 dark:bg-slate-950/35 p-5 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
                  <h4 className="text-xs uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1.5">
                    <ListOrdered className="w-3.5 h-3.5 text-slate-400" />
                    Sisa Nomor Urut di Dalam Pot ({state.remainingOrderNumbers.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {state.remainingOrderNumbers.length === 0 ? (
                      <span className="text-xs italic text-slate-500">Pot kosong. Seluruh nomor urut sudah selesai diundi!</span>
                    ) : (
                      state.remainingOrderNumbers.map((num) => (
                        <div
                          key={`rem-num-${num}`}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900/60 dark:hover:bg-slate-900/90 border border-slate-200 dark:border-slate-800/80 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                        >
                          <span>🔢</span>
                          <span>Nomor {num}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* ================= STAGE 1 DONE: REVIEW & TRANSITION ================= */}
            {state.stage === 'phase1_done' && (
              <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 text-center space-y-6 shadow-xl animate-scale-up">
                
                <div className="max-w-md mx-auto space-y-4">
                  <div className="relative mx-auto w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                    <span className="absolute -top-1 -right-1 w-6 h-6 bg-emerald-500 text-white rounded-full font-bold text-xs flex items-center justify-center border-2 border-slate-950">
                      ✓
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-xl md:text-2xl font-display font-bold text-slate-900 dark:text-white">
                      Tahap 1 Selesai!
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Seluruh peserta telah resmi memperoleh nomor urut undian mereka. Urutan pengundian negara sekarang dikunci.
                    </p>
                  </div>
                </div>

                <div className="py-8">
                  <button
                    id="btn-mulai-tahap-2"
                    onClick={transitionToPhase2}
                    className="group relative px-8 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-display font-extrabold text-base md:text-lg rounded-2xl shadow-xl shadow-emerald-500/10 hover:shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-3 mx-auto cursor-pointer animate-pulse"
                  >
                    <span>🚀 Lanjut ke Tahap 2: Undian Negara</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

              </div>
            )}

            {/* ================= STAGE 2: DRAWING THE COUNTRIES ================= */}
            {state.stage === 'phase2_drawing' && activeParticipant && (
              <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl animate-scale-up">
                
                {/* Stage indicator and progress bar */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 text-xs uppercase font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 dark:text-emerald-400 rounded-full font-bold">
                        Tahap 2: Pengundian Negara
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Progress: <span className="text-emerald-500 font-bold">Peserta ke-{state.currentStep + 1} dari 8</span>
                    </div>
                  </div>

                  {/* High Quality Progress Bar */}
                  <div className="h-3 bg-slate-200 dark:bg-slate-950 rounded-full overflow-hidden border border-slate-300/30 dark:border-slate-800/50 p-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-emerald-500 rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(16,185,129,0.3)]"
                      style={{ width: `${((state.currentStep + (isStepDrawn ? 1 : 0)) / 8) * 100}%` }}
                    />
                  </div>
                </div>

                {/* CURRENT ACTIVE TURN BOX */}
                <div className="relative p-6 bg-slate-100 dark:bg-slate-950/60 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-inner flex flex-col md:flex-row justify-between items-center gap-6 overflow-hidden">
                  
                  {/* Decorative faint background glowing text */}
                  <div className="absolute right-0 bottom-0 text-7xl font-display font-extrabold opacity-5 dark:opacity-10 text-slate-300 dark:text-slate-700 select-none pointer-events-none translate-y-6 translate-x-4">
                    #{state.currentStep + 1}
                  </div>

                  <div className="space-y-2 text-center md:text-left z-10">
                    <div className="text-xs uppercase font-mono tracking-widest text-amber-500 dark:text-amber-400 font-extrabold flex items-center justify-center md:justify-start gap-1.5">
                      <Flame className="w-4 h-4 text-amber-500" />
                      Giliran Mengundi
                    </div>
                    <div className="flex items-center justify-center md:justify-start gap-3">
                      <span className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-display font-black flex items-center justify-center text-lg shadow-md shadow-amber-500/10">
                        {activeParticipant.orderNumber}
                      </span>
                      <h3 className="text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-wide">
                        {activeParticipant.name}
                      </h3>
                    </div>
                  </div>

                  {/* Draw button or step success status */}
                  <div className="z-10 shrink-0 w-full md:w-auto text-center">
                    {!isStepDrawn && !isRollingStage2 && (
                      <button
                        id="btn-acak-negara"
                        onClick={handleAcakNegara}
                        disabled={isRollingStage2}
                        className={`w-full md:w-auto px-8 py-3.5 bg-gradient-to-r ${
                          state.remainingCountries.length === 1
                            ? 'from-amber-500 to-amber-600 text-slate-950 shadow-amber-500/20'
                            : 'from-emerald-500 to-emerald-600 text-white shadow-emerald-500/20'
                        } hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 font-display font-black uppercase text-base rounded-xl shadow-lg`}
                      >
                        {state.remainingCountries.length === 1 ? (
                          <span>🎁 AMBIL SISA NEGARA ({state.remainingCountries[0]})</span>
                        ) : (
                          <span>🎲 ACAK NEGARA</span>
                        )}
                      </button>
                    )}

                    {isStepDrawn && (
                      <div className="space-y-3">
                        <div className="inline-flex items-center gap-1.5 text-xs text-emerald-500 font-mono font-bold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full animate-pulse">
                          <CheckCircle2 className="w-4 h-4" />
                          BERHASIL TERPILIH!
                        </div>
                        {state.currentStep < 7 ? (
                          <button
                            id="btn-next-participant"
                            onClick={handleNextParticipant}
                            className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-display font-bold rounded-xl shadow-lg shadow-amber-500/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <span>Peserta Berikutnya</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>

                {/* SLOT MACHINE AREA */}
                <SlotMachine
                  isRolling={isRollingStage2}
                  items={state.remainingCountries}
                  targetItem={pendingCountry}
                  onComplete={handleSlotMachineComplete}
                  flagMapping={COUNTRY_FLAGS}
                  type="country"
                />

                {/* SISA NEGARA (REMAINING COUNTRIES BADGES) */}
                <div className="space-y-3 bg-slate-950/10 dark:bg-slate-950/35 p-5 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
                  <h4 className="text-xs uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    Sisa Negara di Dalam Pot ({state.remainingCountries.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {state.remainingCountries.length === 0 ? (
                      <span className="text-xs italic text-slate-500">Pot kosong. Seluruh negara sudah selesai diundi!</span>
                    ) : (
                      state.remainingCountries.map((country) => (
                        <div
                          key={`rem-${country}`}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900/60 dark:hover:bg-slate-900/90 border border-slate-200 dark:border-slate-800/80 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                        >
                          <span className="text-lg filter drop-shadow-sm select-none">{COUNTRY_FLAGS[country] || '⚽'}</span>
                          <span>{country}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* ================= STAGE 3: ALL DRAW COMPLETED ================= */}
            {state.stage === 'phase2_done' && (
              <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 text-center space-y-6 shadow-xl animate-scale-up">
                
                <div className="max-w-md mx-auto space-y-4">
                  <div className="relative mx-auto w-24 h-24 bg-amber-500/10 rounded-full flex items-center justify-center border border-amber-500/20 animate-bounce-short">
                    <Trophy className="w-12 h-12 text-amber-500" />
                    <Sparkles className="absolute -top-1 -right-1 w-8 h-8 text-amber-400 animate-spin" />
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-2xl md:text-3xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-200">
                      Pengundian Selesai!
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Seluruh peserta telah resmi memperoleh negara bagian masing-masing untuk babak 8 besar Piala Dunia 2026. Semoga beruntung dan selamat bertanding!
                    </p>
                  </div>
                </div>

                <div className="py-2 flex flex-wrap justify-center gap-3">
                  <button
                    onClick={handleDownloadPng}
                    className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-display font-extrabold text-sm rounded-xl shadow-lg shadow-amber-500/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Simpan Sebagai Gambar PNG
                  </button>
                  <button
                    onClick={handlePrintPdf}
                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-display font-extrabold text-sm rounded-xl border border-slate-300 dark:border-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Download Hasil (PDF)
                  </button>
                </div>

              </div>
            )}

            {/* LIVE SCOREBOARD OR DRAW TABLE DISPLAY */}
            <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-6 shadow-lg space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200/80 dark:border-slate-800/80 pb-3">
                <h3 className="font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-500" />
                  Daftar Hasil Terkini
                </h3>
                <span className="text-xs font-mono bg-slate-100 dark:bg-slate-950 px-2.5 py-1 rounded-full border border-slate-200/50 dark:border-slate-800 text-slate-400">
                  Total: {state.participants.filter(p => p.assignedCountry).length}/8 Terundi
                </span>
              </div>

              {/* Table list */}
              <div className="overflow-hidden border border-slate-200/80 dark:border-slate-800/80 rounded-xl bg-slate-950/5 dark:bg-slate-950/30">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 font-mono text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-center w-16">No</th>
                      <th className="px-4 py-3 font-semibold">Nama Peserta</th>
                      <th className="px-4 py-3 font-semibold">Negara Rekanan</th>
                      <th className="px-4 py-3 font-semibold text-right hidden sm:table-cell">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/50">
                    {sortedParticipantsByOrder().map((p, idx) => {
                      const isUnassigned = p.orderNumber === null;
                      const hasCountry = p.assignedCountry !== null;
                      
                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-slate-200/20 dark:hover:bg-slate-900/30 transition-colors ${
                            !isUnassigned && p.orderNumber === state.currentStep + 1 && (state.stage === 'phase1_done' || state.stage === 'phase2_drawing')
                              ? 'bg-amber-500/5 dark:bg-amber-500/5 font-semibold'
                              : ''
                          }`}
                        >
                          {/* Number Badge */}
                          <td className="px-4 py-3.5 text-center">
                            {p.orderNumber ? (
                              <span className="inline-flex w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono font-bold items-center justify-center">
                                {p.orderNumber}
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 font-mono text-xs">-</span>
                            )}
                          </td>

                          {/* Participant Name */}
                          <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                            <div className="flex items-center gap-1.5">
                              {p.name}
                              {!isUnassigned && p.orderNumber === state.currentStep + 1 && (state.stage === 'phase1_done' || state.stage === 'phase2_drawing') && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                              )}
                            </div>
                          </td>

                          {/* Country Draw Result */}
                          <td className="px-4 py-3.5">
                            {hasCountry ? (
                              <div className="flex items-center gap-2">
                                <span className="text-xl filter drop-shadow-sm select-none" role="img" aria-label="bendera">
                                  {COUNTRY_FLAGS[p.assignedCountry!] || '⚽'}
                                </span>
                                <span className="text-amber-600 dark:text-amber-400 font-bold tracking-wide">
                                  {p.assignedCountry}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                                Belum Terundi
                              </span>
                            )}
                          </td>

                          {/* Draw Timestamp */}
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-400 hidden sm:table-cell">
                            {p.drawTimestamp ? (
                              <span className="flex items-center justify-end gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                {p.drawTimestamp}
                              </span>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </section>

          {/* RIGHT PANEL (5 cols in desktop) - Rules, Countries array overview */}
          <section className="lg:col-span-5 xl:col-span-4 space-y-6">

            {/* EXPORT OPTIONS QUICK PANEL (ONLY SHOWS IF AT LEAST 1 COUNTRY IS ASSIGNED) */}
            {state.participants.some(p => p.assignedCountry) && (
              <div className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 backdrop-blur-md border border-amber-500/20 rounded-2xl p-5 shadow-lg space-y-3 animate-fade-in">
                <h4 className="font-display font-bold text-slate-900 dark:text-amber-400 text-sm flex items-center gap-1.5 uppercase tracking-wider">
                  <Download className="w-4 h-4 text-amber-500" />
                  Ekspor Hasil Undian
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Simpan tabel rekaman arisan resmi ke dalam perangkat Anda agar tidak hilang.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleDownloadPng}
                    className="px-3 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-display font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Simpan PNG
                  </button>
                  <button
                    onClick={handlePrintPdf}
                    className="px-3 py-2.5 bg-slate-200 dark:bg-slate-900 hover:bg-slate-300 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-display font-extrabold text-xs rounded-xl border border-slate-300 dark:border-slate-800 transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak PDF
                  </button>
                </div>
              </div>
            )}

            {/* WORLD CUP 2026 INFO & CURRENT STATS */}
            <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-5 shadow-lg space-y-4">
              <h4 className="font-display font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5 uppercase tracking-wide">
                <Trophy className="w-4 h-4 text-amber-500" />
                Informasi & Aturan Main
              </h4>
              <ul className="space-y-3 text-xs md:text-sm text-slate-600 dark:text-slate-300">
                <li className="flex gap-2 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>
                    <strong>Tahap 1:</strong> Mengacak daftar 8 peserta secara acak untuk memperoleh nomor urut urutan mengundi 1 sampai 8.
                  </span>
                </li>
                <li className="flex gap-2 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>
                    <strong>Tahap 2:</strong> Pengundian negara untuk menentukan negara rekanan babak 8 besar yang diwakili oleh masing-masing peserta.
                  </span>
                </li>
                <li className="flex gap-2 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>
                    <strong>Urutan Berantai:</strong> Negara diundi satu per satu secara berurutan sesuai nomor urut peserta yang dikunci dari Tahap 1.
                  </span>
                </li>
                <li className="flex gap-2 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>
                    <strong>Keamanan Pengundian:</strong> Setiap peserta mendapatkan tepat 1 negara yang unik. Tidak ada negara ataupun peserta ganda.
                  </span>
                </li>
                <li className="flex gap-2 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>
                    <strong>Local Persistence:</strong> Hasil undian disimpan secara otomatis di Local Storage browser. Data aman jika halaman di-refresh.
                  </span>
                </li>
              </ul>
            </div>

            {/* DEFAULT INITIAL CONFIG PREVIEW */}
            <div className="bg-gradient-to-br from-slate-900/40 to-slate-950/40 dark:from-slate-950/40 dark:to-slate-900/20 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl p-5 shadow-lg space-y-3">
              <h4 className="font-display font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5 uppercase tracking-wide">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Negara Terdaftar ({state.initialCountries.length})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {state.initialCountries.map((country) => (
                  <div key={`init-${country}`} className="px-2.5 py-1.5 bg-slate-950/10 dark:bg-slate-950/30 border border-slate-200/50 dark:border-slate-800/50 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>{COUNTRY_FLAGS[country] || '⚽'}</span>
                    <span className="truncate">{country}</span>
                  </div>
                ))}
              </div>
            </div>

          </section>

        </main>

        {/* FOOTER BAR */}
        <footer className="mt-12 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 text-center text-xs text-slate-500 dark:text-slate-400">
          <p>© 2026 Arisan Negara 8 Besar Piala Dunia • Seluruh Hak Cipta Dilindungi</p>
          <p className="mt-1 text-[10px] font-mono opacity-80 uppercase tracking-widest text-amber-500/80">FIFA WORLD CUP 2026 OFFICIAL LOTTERY ENGINE</p>
        </footer>

      </div>

      {/* SETTINGS MODAL */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentParticipants={state.participants}
        currentCountries={state.initialCountries}
        onSave={handleSaveSettings}
        isDrawInProgress={state.stage !== 'setup' && state.stage !== 'phase2_done'}
      />

      {/* RESET CONFIRMATION MODAL */}
      <ResetConfirmModal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
      />

      {/* ========================================================= */}
      {/* 2. PRINT SECTION - HIDDEN IN SCREEN, SHOWN ONLY IN PRINT (PDF) */}
      {/* ========================================================= */}
      <div id="print-area" className="hidden">
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ fontSize: '28px', color: '#d97706', margin: '0 0 5px 0', fontFamily: 'sans-serif', fontWeight: 'bold' }}>
            LAPORAN RESMI HASIL UNDIAN
          </h1>
          <h2 style={{ fontSize: '20px', color: '#0f172a', margin: '0 0 15px 0', fontFamily: 'sans-serif', fontWeight: 'normal', letterSpacing: '1px' }}>
            ARISAN 8 BESAR PIALA DUNIA 2026
          </h2>
          <div style={{ width: '100px', height: '4px', background: '#d97706', margin: '0 auto 20px auto' }}></div>
          <p style={{ fontSize: '14px', color: '#64748b', margin: '0' }}>
            Dihasilkan secara otomatis oleh sistem draw terenkripsi pada waktu di bawah ini.
          </p>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px', fontFamily: 'sans-serif' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
              <th style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', fontSize: '14px', width: '80px', color: '#d97706' }}>No</th>
              <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold', fontSize: '14px', color: '#1e293b' }}>Nama Peserta</th>
              <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold', fontSize: '14px', color: '#1e293b' }}>Negara Rekanan</th>
              <th style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold', fontSize: '14px', color: '#64748b', width: '120px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedParticipantsByOrder().map((p, idx) => (
              <tr key={`print-row-${p.id}`} style={{ borderBottom: '1px solid #e2e8f0', background: idx % 2 === 0 ? '#f8fafc' : '#ffffff' }}>
                <td style={{ padding: '14px 12px', textAlign: 'center', fontSize: '14px', fontWeight: 'bold', fontFamily: 'monospace' }}>
                  {p.orderNumber || idx + 1}
                </td>
                <td style={{ padding: '14px 12px', fontSize: '15px', fontWeight: 'bold', color: '#0f172a' }}>
                  {p.name}
                </td>
                <td style={{ padding: '14px 12px', fontSize: '15px', color: '#d97706', fontWeight: 'bold' }}>
                  {p.assignedCountry ? `${COUNTRY_FLAGS[p.assignedCountry] || ''} ${p.assignedCountry}` : 'Belum Diundi'}
                </td>
                <td style={{ padding: '14px 12px', textAlign: 'right', fontSize: '13px', color: p.assignedCountry ? '#10b981' : '#f59e0b', fontWeight: '600' }}>
                  {p.assignedCountry ? 'Sah (Terundi)' : 'Tertunda'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ marginTop: '50px', borderTop: '1px solid #e2e8f0', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'sans-serif' }}>
          <div>
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: '0' }}>Sistem Verifikasi Draw Piala Dunia 2026</p>
            <p style={{ fontSize: '12px', color: '#d97706', fontWeight: 'bold', margin: '2px 0 0 0' }}>Waktu Cetak: {new Date().toLocaleString('id-ID')} WIB</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ width: '150px', borderBottom: '1px solid #94a3b8', height: '40px', margin: '0 0 5px auto' }}></div>
            <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b', margin: '0' }}>Ketua Panitia Arisan</p>
          </div>
        </div>
      </div>

    </div>
  );
}
