/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Trophy, Flame, Star, Hash, Sparkles, Users } from 'lucide-react';
import { audio } from '../utils/AudioEngine';

interface SlotMachineProps {
  isRolling: boolean;
  items: string[]; // either countries or numbers or participant names as strings
  targetItem: string | null;
  onComplete: () => void;
  flagMapping: Record<string, string>;
  type: 'number' | 'country' | 'participant';
}

const WHEEL_COLORS = [
  '#f59e0b', // Amber 500
  '#10b981', // Emerald 500
  '#3b82f6', // Blue 500
  '#ec4899', // Pink 500
  '#8b5cf6', // Purple 500
  '#ef4444', // Red 500
  '#06b6d4', // Cyan 500
  '#14b8a6', // Teal 500
];

export const SlotMachine: React.FC<SlotMachineProps> = ({
  isRolling,
  items,
  targetItem,
  onComplete,
  flagMapping,
  type,
}) => {
  const [countdown, setCountdown] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'countdown' | 'spinning' | 'revealed'>('idle');
  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [isPointerWiggling, setIsPointerWiggling] = useState<boolean>(false);
  const [revealedItem, setRevealedItem] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const currentRotationRef = useRef<number>(0);
  const lastTickIndexRef = useRef<number>(-1);

  const cx = 150;
  const cy = 150;
  const r = 135;
  const rInner = 45;

  // Stable color assigner based on string hash
  const getStableColor = (item: string, index: number) => {
    let hash = 0;
    for (let i = 0; i < item.length; i++) {
      hash = item.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colorIndex = Math.abs(hash + index) % WHEEL_COLORS.length;
    return WHEEL_COLORS[colorIndex];
  };

  // Get flag or symbol
  const getVisualDecor = (val: string | null) => {
    if (!val) return '⚽';
    if (type === 'number') {
      return '🔢';
    }
    if (type === 'participant') {
      return '👤';
    }
    return flagMapping[val] || '🏆';
  };

  // Trigger effect when rolling status changes
  useEffect(() => {
    if (isRolling && targetItem) {
      if (items.length <= 1) {
        startInstantFlow();
      } else {
        startFlow();
      }
    } else if (!isRolling) {
      setPhase('idle');
      setCountdown(null);
      setRevealedItem(null);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      audio.stopDrumRoll(false);
    };
  }, [isRolling, targetItem, items.length]);

  const startInstantFlow = () => {
    setPhase('revealed');
    setRevealedItem(targetItem);
    audio.playFanfare();

    timerRef.current = setTimeout(() => {
      onComplete();
    }, 1800);
  };

  const startFlow = () => {
    setPhase('countdown');
    setCountdown(3);
    audio.playCountdown(false);

    let count = 3;
    const runCountdown = () => {
      timerRef.current = setTimeout(() => {
        count--;
        if (count > 0) {
          setCountdown(count);
          audio.playCountdown(false);
          runCountdown();
        } else {
          setCountdown(0);
          audio.playCountdown(true);
          
          timerRef.current = setTimeout(() => {
            setCountdown(null);
            startRouletteSpin();
          }, 450);
        }
      }, 1000);
    };

    runCountdown();
  };

  const startRouletteSpin = () => {
    setPhase('spinning');
    audio.startDrumRoll();

    const pool = items.length > 0 ? items : ['?'];
    const targetIndex = pool.indexOf(targetItem || '');
    const activeTargetIndex = targetIndex >= 0 ? targetIndex : 0;

    const N = pool.length;
    const sliceAngle = 360 / N;

    // Angle of target slice center on the wheel
    const winningCenterAngle = activeTargetIndex * sliceAngle + sliceAngle / 2;

    // Top needle is at 270 degrees.
    // We want winningCenterAngle + wheelRotation = 270 degrees.
    // So target wheel rotation = 270 - winningCenterAngle.
    const startRotation = currentRotationRef.current % 360;
    const additionalSpin = 360 * 15; // Spin 15 full times for high excitement over 12 seconds
    let angleDifference = (270 - winningCenterAngle - startRotation) % 360;
    if (angleDifference < 0) angleDifference += 360;

    const targetRotation = currentRotationRef.current + additionalSpin + angleDifference;
    const duration = 12000; // 12.0 seconds of suspenseful spinning
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Quintic ease-out deceleration (much smoother trailing speed deceleration)
      const easeOut = (x: number) => 1 - Math.pow(1 - x, 5);
      const currentRotation = currentRotationRef.current + (targetRotation - currentRotationRef.current) * easeOut(progress);

      setWheelRotation(currentRotation);

      // Audio ticks and pointer wiggling logic
      const pointerAngleOnWheel = (270 - currentRotation) % 360;
      const normalizedAngle = pointerAngleOnWheel < 0 ? pointerAngleOnWheel + 360 : pointerAngleOnWheel;
      const currentSliceIndex = Math.floor(normalizedAngle / sliceAngle);

      if (currentSliceIndex !== lastTickIndexRef.current) {
        lastTickIndexRef.current = currentSliceIndex;
        audio.playTick();
        
        // Trigger bouncy spring needle wiggle
        setIsPointerWiggling(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setIsPointerWiggling(false);
        }, 85);
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Landing complete!
        setWheelRotation(targetRotation);
        currentRotationRef.current = targetRotation;
        setRevealedItem(targetItem);
        setPhase('revealed');

        audio.stopDrumRoll(true);
        audio.playFanfare();

        timerRef.current = setTimeout(() => {
          onComplete();
        }, 2200);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  // Helper to generate SVG path for donut slice
  const getSlicePath = (start: number, end: number) => {
    const radStart = (start * Math.PI) / 180;
    const radEnd = (end * Math.PI) / 180;
    
    const x1 = cx + r * Math.cos(radStart);
    const y1 = cy + r * Math.sin(radStart);
    const x2 = cx + r * Math.cos(radEnd);
    const y2 = cy + r * Math.sin(radEnd);
    
    const x3 = cx + rInner * Math.cos(radEnd);
    const y3 = cy + rInner * Math.sin(radEnd);
    const x4 = cx + rInner * Math.cos(radStart);
    const y4 = cy + rInner * Math.sin(radStart);
    
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`;
  };

  const pool = items.length > 0 ? items : ['?'];
  const N = pool.length;
  const sliceAngle = 360 / N;

  return (
    <div className="relative flex flex-col items-center justify-center p-6 bg-slate-950/45 backdrop-blur-md border border-amber-500/20 rounded-2xl shadow-inner w-full overflow-hidden min-h-[460px] md:min-h-[520px]">
      
      {/* Decorative Golden Corner Lights */}
      <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-amber-500 animate-ping" />
      <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500 animate-ping" />
      <div className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-amber-500 animate-ping" />
      <div className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-amber-500 animate-ping" />

      {/* ROULETTE WRAPPER WITH 3D NEON EFFECT */}
      <div className="relative flex flex-col items-center justify-center space-y-6 w-full max-w-sm">
        
        {/* THE MAIN ROLET SPINNER WHEEL CONTAINER */}
        <div className="relative w-[280px] h-[280px] md:w-[320px] md:h-[320px] flex items-center justify-center rounded-full bg-gradient-to-b from-slate-950 to-slate-900 border-[8px] border-amber-500/90 shadow-2xl p-0.5">
          
          {/* External golden border shadow and glows */}
          <div className="absolute inset-0 rounded-full border-4 border-amber-400/40 animate-pulse pointer-events-none" />
          <div className="absolute -inset-1 rounded-full bg-amber-500/10 blur-xl pointer-events-none" />

          {/* SPINNING ROLET WHEEL */}
          <div
            className="w-full h-full relative"
            style={{
              transform: `rotate(${wheelRotation}deg)`,
              transformOrigin: 'center center',
            }}
          >
            <svg
              viewBox="0 0 300 300"
              className="w-full h-full select-none"
              style={{ overflow: 'visible' }}
            >
              {N === 1 ? (
                // Special case for single remaining item: solid full golden donut
                <g>
                  <circle cx={cx} cy={cy} r={r} fill={getStableColor(pool[0], 0)} />
                  <circle cx={cx} cy={cy} r={rInner} fill="#020617" />
                </g>
              ) : (
                // Draw all segments
                pool.map((item, idx) => {
                  const startAngle = idx * sliceAngle;
                  const endAngle = (idx + 1) * sliceAngle;
                  
                  // Inset slightly to make borders/dividers visible
                  const gap = N > 1 ? 0.6 : 0;
                  const d = getSlicePath(startAngle + gap / 2, endAngle - gap / 2);
                  const fillColor = getStableColor(item, idx);
                  
                  // Text radial alignment calculations
                  const midAngle = startAngle + sliceAngle / 2;
                  const rText = (r + rInner) / 2 + 5;
                  const tx = cx + rText * Math.cos((midAngle * Math.PI) / 180);
                  const ty = cy + rText * Math.sin((midAngle * Math.PI) / 180);
                  
                  // Adjust label text orientation to always be right-side up
                  let textRotation = midAngle;
                  if (midAngle > 90 && midAngle < 270) {
                    textRotation += 180;
                  }

                  return (
                    <g key={`slice-${idx}-${item}`}>
                      {/* Colored Segment arc path */}
                      <path
                        d={d}
                        fill={fillColor}
                        className="transition-all duration-300 hover:brightness-110 cursor-default"
                        id={`slice-path-${idx}`}
                      />
                      
                      {/* Sector border pins / studs */}
                      <circle
                        cx={cx + r * Math.cos((startAngle * Math.PI) / 180)}
                        cy={cy + r * Math.sin((startAngle * Math.PI) / 180)}
                        r="3.5"
                        fill="#facc15"
                        stroke="#78350f"
                        strokeWidth="1"
                      />

                      {/* Text Label with dynamic scaling */}
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#ffffff"
                        fontSize={type === 'number' ? (N > 6 ? '16' : '20') : (N > 6 ? '10' : '12')}
                        fontWeight="900"
                        fontFamily="sans-serif"
                        className="drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.85)] tracking-wide"
                        transform={`rotate(${textRotation}, ${tx}, ${ty})`}
                      >
                        {item.length > 8 ? `${item.substring(0, 7)}.` : item}
                      </text>
                    </g>
                  );
                })
              )}
            </svg>
          </div>

          {/* STATIC OVERLAYS (NOT ROTATING WITH THE WHEEL) */}
          
          {/* NEEDLE/POINTER PIN (AT THE TOP) */}
          <div className="absolute top-[-10px] left-1/2 -translate-x-1/2 z-30">
            <svg width="30" height="30" viewBox="0 0 30 30" style={{ overflow: 'visible' }}>
              <path
                d="M 5 2 L 25 2 L 15 28 Z"
                fill="#f59e0b"
                stroke="#78350f"
                strokeWidth="2"
                className="drop-shadow-lg"
                style={{
                  transform: `rotate(${isPointerWiggling ? -14 : 0}deg)`,
                  transformOrigin: '15px 2px',
                  transition: isPointerWiggling ? 'none' : 'transform 90ms cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                }}
              />
              <circle cx="15" cy="5" r="3" fill="#fef08a" />
            </svg>
          </div>

          {/* PREMIUM CENTER INNER HUB */}
          <div className="absolute w-[94px] h-[94px] md:w-[104px] md:h-[104px] rounded-full bg-slate-950 border-4 border-amber-500/80 shadow-2xl flex flex-col items-center justify-center z-20 overflow-hidden">
            
            {/* Pulsing inner rings */}
            <div className="absolute inset-0 rounded-full border-2 border-amber-500/10 animate-ping" />
            <div className="absolute inset-2 rounded-full border border-dashed border-amber-500/20 animate-spin" style={{ animationDuration: '20s' }} />

            {/* Hub display based on drawing phase */}
            {phase === 'idle' && (
              <div className="text-center z-10 flex flex-col items-center justify-center">
                {type === 'number' ? (
                  <Hash className="w-6 h-6 text-amber-500 animate-pulse" />
                ) : type === 'participant' ? (
                  <Users className="w-6 h-6 text-indigo-400 animate-pulse" />
                ) : (
                  <Trophy className="w-6 h-6 text-emerald-400 animate-pulse" />
                )}
                <span className="text-[10px] font-mono font-bold text-amber-500/80 uppercase tracking-wider mt-0.5">ROLET</span>
              </div>
            )}

            {phase === 'countdown' && countdown !== null && (
              <span className="text-3xl md:text-4xl font-display font-black text-amber-400 select-none drop-shadow-[0_0_10px_rgba(245,158,11,0.5)] animate-bounce z-10">
                {countdown === 0 ? 'GO!' : countdown}
              </span>
            )}

            {phase === 'spinning' && (
              <div className="text-center z-10 flex flex-col items-center justify-center animate-pulse">
                <Flame className="w-7 h-7 text-emerald-400 animate-bounce" />
                <span className="text-[9px] font-mono font-extrabold text-emerald-400 tracking-widest uppercase">ACAK...</span>
              </div>
            )}

            {phase === 'revealed' && (
              <div className="text-center z-10 flex flex-col items-center justify-center animate-scale-up">
                <span className="text-2xl md:text-3xl filter drop-shadow-md leading-none select-none">
                  {getVisualDecor(revealedItem)}
                </span>
                <span className="text-[10px] font-mono font-black text-amber-400 tracking-wider uppercase mt-1">
                  {type === 'number' ? `NOMOR ${revealedItem}` : type === 'participant' ? 'TERPILIH!' : 'MENANG!'}
                </span>
              </div>
            )}
          </div>

        </div>

        {/* BOTTOM STATUS/REVEAL CARD */}
        <div className="w-full text-center z-10">
          {phase === 'idle' && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 animate-fade-in">
              <p className="text-xs font-semibold text-slate-400 leading-relaxed">
                {type === 'number' 
                  ? 'Siap memutar rolet nomor urut. Klik tombol ACAK NOMOR URUT!'
                  : type === 'participant'
                  ? 'Siap memutar rolet pengambil pertama. Klik tombol ACAK PENGAMBIL PERTAMA!'
                  : 'Siap memutar rolet negara. Klik tombol ACAK NEGARA!'
                }
              </p>
            </div>
          )}

          {phase === 'countdown' && (
            <div className="text-xs font-mono font-extrabold text-amber-500/90 uppercase tracking-widest animate-pulse">
              ⚙️ Menyiapkan putaran rolet...
            </div>
          )}

          {phase === 'spinning' && (
            <div className="bg-slate-900/40 border border-slate-800/40 rounded-xl px-4 py-2 flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 animate-spin" />
              <p className="text-xs font-mono font-bold text-emerald-400 tracking-wider uppercase">
                Rolet sedang berputar kencang...
              </p>
            </div>
          )}

          {phase === 'revealed' && revealedItem && (
            <div className="w-full max-w-sm flex flex-col items-center space-y-2 animate-scale-up">
              {/* Grand winner name and decor */}
              <div className="relative w-full py-4 px-5 bg-gradient-to-r from-amber-500/10 via-slate-900/95 to-amber-500/10 border border-amber-500 rounded-xl shadow-lg flex items-center justify-center gap-3">
                <span className="text-3xl select-none animate-bounce">{getVisualDecor(revealedItem)}</span>
                <div className="text-left">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-extrabold">
                    {type === 'participant' ? 'Pengambil Pertama Terpilih' : 'Hasil Putaran Rolet'}
                  </div>
                  <div className="text-xl md:text-2xl font-display font-extrabold text-white tracking-wide uppercase drop-shadow-md">
                    {type === 'number' ? `NOMOR URUT ${revealedItem}` : revealedItem}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
