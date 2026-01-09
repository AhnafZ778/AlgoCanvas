/**
 * AlgoCanvas - Execution Store
 * 
 * Manages:
 * - Generated Python code from canvas elements
 * - Pyodide runtime execution
 * - Console output capture
 * - Highlighted lines for playback
 */

import { create } from 'zustand';
import { runPythonCode, isPyodideLoaded, isPyodideLoading } from '@/lib/runtime/pyodide';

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
  
  /** Whether Pyodide is loading */
  isLoading: boolean;
  
  /** Execution time in milliseconds */
  executionTime: number | null;
}

interface ExecutionActions {
  setGeneratedCode: (code: string) => void;
  setHighlightedLine: (line: number | null) => void;
  appendOutput: (line: string) => void;
  clearOutput: () => void;
  setError: (error: string | null) => void;
  setIsRunning: (running: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  reset: () => void;
  
  /** Execute the generated code using Pyodide */
  executeCode: () => Promise<void>;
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
  isLoading: false,
  executionTime: null,
};

// =============================================================================
// STORE IMPLEMENTATION
// =============================================================================

export const useExecutionStore = create<ExecutionStore>()((set, get) => ({
  ...initialState,

  setGeneratedCode: (code) => set({ generatedCode: code }),
  
  setHighlightedLine: (line) => set({ highlightedLine: line }),
  
  appendOutput: (line) => set((state) => ({ 
    output: [...state.output, line] 
  })),
  
  clearOutput: () => set({ output: [], error: null }),
  
  setError: (error) => set({ error }),
  
  setIsRunning: (isRunning) => set({ isRunning }),
  
  setIsLoading: (isLoading) => set({ isLoading }),
  
  reset: () => set(initialState),
  
  executeCode: async () => {
    const { generatedCode } = get();
    
    // Import playback store dynamically to avoid circular deps
    const { usePlaybackStore } = await import('./usePlaybackStore');
    
    // Clear previous output and traces
    set({ 
      output: [], 
      error: null, 
      isLoading: !isPyodideLoaded(),
      isRunning: true,
      executionTime: null,
    });
    usePlaybackStore.getState().clearTraces();
    
    // Show loading message if Pyodide needs to be loaded
    if (!isPyodideLoaded()) {
      set((state) => ({ 
        output: [...state.output, '⏳ Loading Python runtime (first time only)...'] 
      }));
    }
    
    try {
      const result = await runPythonCode(generatedCode, (line) => {
        // Real-time output streaming
        set((state) => ({ output: [...state.output, line] }));
      });
      
      set({ isLoading: false });
      
      if (!result.success && result.error) {
        set({ error: result.error });
      }
      
      // Pass traces to playback store
      if (result.traces && result.traces.length > 0) {
        usePlaybackStore.getState().setTraces(result.traces);
      }
      
      // Add execution summary
      const traceInfo = result.traces?.length 
        ? ` | ${result.traces.length} steps traced`
        : '';
      
      set((state) => ({
        output: [
          ...state.output,
          '',
          `✅ Execution completed in ${result.executionTime.toFixed(0)}ms${traceInfo}`,
        ],
        executionTime: result.executionTime,
      }));
      
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      set({ 
        error: errorMsg,
        isLoading: false,
      });
    } finally {
      set({ isRunning: false });
    }
  },
}));

// =============================================================================
// HELPER EXPORTS
// =============================================================================

export { isPyodideLoaded, isPyodideLoading };
