/**
 * AlgoCanvas - Playback Store
 * 
 * Manages the time-travel debugging state:
 * - Execution traces from Python sys.settrace
 * - Current playback position
 * - Play/Pause state
 */

import { create } from 'zustand';

// =============================================================================
// TYPES
// =============================================================================

export interface TraceStep {
  /** Step index (0-indexed) */
  stepId: number;
  
  /** Line number in the generated code (1-indexed) */
  lineNo: number;
  
  /** Type of trace event */
  event: 'line' | 'call' | 'return';
  
  /** Local variables at this step (name -> repr value) */
  locals: Record<string, string>;
  
  /** Optional: Element ID associated with this line */
  elementId?: string;
}

interface PlaybackState {
  /** All trace steps from execution */
  traces: TraceStep[];
  
  /** Current step index (0-indexed) */
  currentStep: number;
  
  /** Whether auto-playing */
  isPlaying: boolean;
  
  /** Playback speed multiplier */
  playbackSpeed: number;
  
  /** Whether we have traces to show */
  hasTraces: boolean;
  
  /** Line-to-element mapping for highlighting */
  lineToElement: Map<number, string>;
}

interface PlaybackActions {
  /** Load traces from execution */
  setTraces: (traces: TraceStep[]) => void;
  
  /** Set the line-to-element mapping */
  setLineMapping: (mapping: Map<number, string>) => void;
  
  /** Go to next step */
  stepForward: () => void;
  
  /** Go to previous step */
  stepBackward: () => void;
  
  /** Jump to specific step */
  setStep: (step: number) => void;
  
  /** Start auto-play */
  play: () => void;
  
  /** Pause auto-play */
  pause: () => void;
  
  /** Toggle play/pause */
  togglePlay: () => void;
  
  /** Set playback speed */
  setSpeed: (speed: number) => void;
  
  /** Clear all traces */
  clearTraces: () => void;
  
  /** Get current trace step */
  getCurrentTrace: () => TraceStep | null;
  
  /** Get element ID for current step */
  getCurrentElementId: () => string | null;
}

type PlaybackStore = PlaybackState & PlaybackActions;

// =============================================================================
// INITIAL STATE
// =============================================================================

const initialState: PlaybackState = {
  traces: [],
  currentStep: 0,
  isPlaying: false,
  playbackSpeed: 1,
  hasTraces: false,
  lineToElement: new Map(),
};

// =============================================================================
// STORE IMPLEMENTATION
// =============================================================================

export const usePlaybackStore = create<PlaybackStore>()((set, get) => ({
  ...initialState,

  setTraces: (traces) => {
    set({
      traces,
      currentStep: 0,
      hasTraces: traces.length > 0,
      isPlaying: false,
    });
  },

  setLineMapping: (mapping) => {
    set({ lineToElement: mapping });
  },

  stepForward: () => {
    const { traces, currentStep } = get();
    if (currentStep < traces.length - 1) {
      set({ currentStep: currentStep + 1 });
    } else {
      // Reached end, stop playing
      set({ isPlaying: false });
    }
  },

  stepBackward: () => {
    const { currentStep } = get();
    if (currentStep > 0) {
      set({ currentStep: currentStep - 1 });
    }
  },

  setStep: (step) => {
    const { traces } = get();
    if (step >= 0 && step < traces.length) {
      set({ currentStep: step });
    }
  },

  play: () => {
    set({ isPlaying: true });
  },

  pause: () => {
    set({ isPlaying: false });
  },

  togglePlay: () => {
    const { isPlaying } = get();
    set({ isPlaying: !isPlaying });
  },

  setSpeed: (speed) => {
    set({ playbackSpeed: speed });
  },

  clearTraces: () => {
    // Preserve lineToElement mapping - only clear traces and playback state
    set({
      traces: [],
      currentStep: 0,
      isPlaying: false,
      playbackSpeed: 1,
      hasTraces: false,
      // Note: lineToElement is NOT reset here - it's set by CodePanel
    });
  },

  getCurrentTrace: () => {
    const { traces, currentStep } = get();
    return traces[currentStep] ?? null;
  },

  getCurrentElementId: () => {
    const { traces, currentStep, lineToElement } = get();
    const trace = traces[currentStep];
    if (!trace) return null;
    
    // First check if trace has elementId directly
    if (trace.elementId) return trace.elementId;
    
    // Otherwise lookup from line mapping
    return lineToElement.get(trace.lineNo) ?? null;
  },
}));

// =============================================================================
// PLAYBACK TIMER HOOK
// =============================================================================

/**
 * Custom hook to handle auto-play timer
 * Call this from a component to enable auto-stepping
 */
export function usePlaybackTimer() {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const playbackSpeed = usePlaybackStore((s) => s.playbackSpeed);
  const stepForward = usePlaybackStore((s) => s.stepForward);
  const hasTraces = usePlaybackStore((s) => s.hasTraces);
  
  // This would be used with useEffect in a component
  return { isPlaying, playbackSpeed, stepForward, hasTraces };
}
