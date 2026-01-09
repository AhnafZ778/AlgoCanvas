'use client';

/**
 * PlaybackControls - Timeline Scrubber and Controls
 * 
 * Provides time-travel debugging controls:
 * - Play/Pause
 * - Step Forward/Backward
 * - Timeline slider
 * - Speed selector
 */

import React, { useEffect, useRef } from 'react';
import { 
  Play, Pause, SkipBack, SkipForward, 
  ChevronFirst, ChevronLast, Gauge
} from 'lucide-react';
import { usePlaybackStore } from '@/store/usePlaybackStore';

// =============================================================================
// SPEED OPTIONS
// =============================================================================

const SPEED_OPTIONS = [
  { label: '0.5x', value: 0.5 },
  { label: '1x', value: 1 },
  { label: '2x', value: 2 },
  { label: '4x', value: 4 },
];

// =============================================================================
// COMPONENT
// =============================================================================

export function PlaybackControls() {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Playback state
  const traces = usePlaybackStore((s) => s.traces);
  const currentStep = usePlaybackStore((s) => s.currentStep);
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const playbackSpeed = usePlaybackStore((s) => s.playbackSpeed);
  const hasTraces = usePlaybackStore((s) => s.hasTraces);
  
  // Actions
  const stepForward = usePlaybackStore((s) => s.stepForward);
  const stepBackward = usePlaybackStore((s) => s.stepBackward);
  const setStep = usePlaybackStore((s) => s.setStep);
  const togglePlay = usePlaybackStore((s) => s.togglePlay);
  const pause = usePlaybackStore((s) => s.pause);
  const setSpeed = usePlaybackStore((s) => s.setSpeed);
  
  // Auto-play timer
  useEffect(() => {
    if (isPlaying && hasTraces) {
      const interval = 1000 / playbackSpeed;
      timerRef.current = setInterval(() => {
        stepForward();
      }, interval);
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, playbackSpeed, hasTraces, stepForward]);
  
  // Stop playing when reaching end
  useEffect(() => {
    if (currentStep >= traces.length - 1 && isPlaying) {
      pause();
    }
  }, [currentStep, traces.length, isPlaying, pause]);
  
  // Don't render if no traces
  if (!hasTraces) {
    return null;
  }
  
  const currentTrace = traces[currentStep];
  const progress = traces.length > 1 ? (currentStep / (traces.length - 1)) * 100 : 0;
  
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
      <div className="bg-[#1a1a2e]/95 backdrop-blur-md rounded-xl border border-white/10 shadow-2xl px-4 py-3 flex items-center gap-4">
        {/* Step Counter */}
        <div className="text-xs text-gray-400 font-mono min-w-[80px]">
          Step {currentStep + 1} / {traces.length}
        </div>
        
        {/* Controls */}
        <div className="flex items-center gap-1">
          {/* Go to start */}
          <button
            onClick={() => setStep(0)}
            disabled={currentStep === 0}
            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Go to start"
          >
            <ChevronFirst size={18} />
          </button>
          
          {/* Step back */}
          <button
            onClick={stepBackward}
            disabled={currentStep === 0}
            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Step backward"
          >
            <SkipBack size={18} />
          </button>
          
          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="p-2 rounded-full bg-blue-500 hover:bg-blue-400 text-white transition-colors mx-1"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
          </button>
          
          {/* Step forward */}
          <button
            onClick={stepForward}
            disabled={currentStep >= traces.length - 1}
            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Step forward"
          >
            <SkipForward size={18} />
          </button>
          
          {/* Go to end */}
          <button
            onClick={() => setStep(traces.length - 1)}
            disabled={currentStep >= traces.length - 1}
            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Go to end"
          >
            <ChevronLast size={18} />
          </button>
        </div>
        
        {/* Timeline Slider */}
        <div className="relative w-48 h-2 bg-white/10 rounded-full overflow-hidden">
          {/* Progress fill */}
          <div 
            className="absolute inset-y-0 left-0 bg-blue-500 rounded-full transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
          {/* Slider input */}
          <input
            type="range"
            min={0}
            max={traces.length - 1}
            value={currentStep}
            onChange={(e) => setStep(parseInt(e.target.value, 10))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          {/* Thumb indicator */}
          <div 
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg transition-all duration-100 pointer-events-none"
            style={{ left: `calc(${progress}% - 6px)` }}
          />
        </div>
        
        {/* Speed Selector */}
        <div className="flex items-center gap-1 border-l border-white/10 pl-3">
          <Gauge size={14} className="text-gray-500" />
          <select
            value={playbackSpeed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="bg-transparent text-xs text-gray-400 focus:outline-none cursor-pointer"
          >
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#1a1a2e]">
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        
        {/* Current Line Info */}
        {currentTrace && (
          <div className="border-l border-white/10 pl-3 text-xs">
            <span className="text-gray-500">Line </span>
            <span className="text-yellow-400 font-mono">{currentTrace.lineNo}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default PlaybackControls;
