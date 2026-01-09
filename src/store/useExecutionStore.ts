/**
 * AlgoCanvas - Execution Store
 * 
 * Manages:
 * - Generated Python code from canvas elements
 * - Code execution state (for future Pyodide integration)
 * - Highlighted lines for playback
 */

import { create } from 'zustand';

// =============================================================================
// STORE TYPES
// =============================================================================

interface ExecutionState {
  /** Generated Python code from canvas elements */
  generatedCode: string;
  
  /** Currently highlighted line in editor (1-indexed) */
  highlightedLine: number | null;
  
  /** Console output from code execution */
  output: string[];
  
  /** Error message if execution failed */
  error: string | null;
  
  /** Whether code is currently running */
  isRunning: boolean;
}

interface ExecutionActions {
  setGeneratedCode: (code: string) => void;
  setHighlightedLine: (line: number | null) => void;
  appendOutput: (line: string) => void;
  clearOutput: () => void;
  setError: (error: string | null) => void;
  setIsRunning: (running: boolean) => void;
  reset: () => void;
}

type ExecutionStore = ExecutionState & ExecutionActions;

// =============================================================================
// INITIAL STATE
// =============================================================================

const initialState: ExecutionState = {
  generatedCode: '# Generated code will appear here\n',
  highlightedLine: null,
  output: [],
  error: null,
  isRunning: false,
};

// =============================================================================
// STORE IMPLEMENTATION
// =============================================================================

export const useExecutionStore = create<ExecutionStore>()((set) => ({
  ...initialState,

  setGeneratedCode: (code) => set({ generatedCode: code }),
  
  setHighlightedLine: (line) => set({ highlightedLine: line }),
  
  appendOutput: (line) => set((state) => ({ 
    output: [...state.output, line] 
  })),
  
  clearOutput: () => set({ output: [] }),
  
  setError: (error) => set({ error }),
  
  setIsRunning: (isRunning) => set({ isRunning }),
  
  reset: () => set(initialState),
}));
