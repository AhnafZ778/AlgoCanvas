/**
 * AlgoCanvas - Pyodide Runtime
 * 
 * Loads and manages Pyodide (Python in WebAssembly).
 * Includes tracer injection for time-travel debugging.
 */

import type { TraceStep } from '@/store/usePlaybackStore';

// =============================================================================
// PYODIDE TYPES
// =============================================================================

interface PyodideInterface {
  runPython: (code: string) => unknown;
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackage: (packages: string | string[]) => Promise<void>;
  globals: {
    get: (name: string) => unknown;
    set: (name: string, value: unknown) => void;
  };
  setStdout: (options: { batched: (msg: string) => void }) => void;
  setStderr: (options: { batched: (msg: string) => void }) => void;
}

interface LoadPyodideOptions {
  indexURL?: string;
}

declare global {
  interface Window {
    loadPyodide?: (options?: LoadPyodideOptions) => Promise<PyodideInterface>;
  }
}

// =============================================================================
// STATE
// =============================================================================

let pyodideInstance: PyodideInterface | null = null;
let loadingPromise: Promise<PyodideInterface> | null = null;

// =============================================================================
// PYTHON TRACER CODE
// =============================================================================

/**
 * Python code injected before user code to capture execution traces.
 * Uses sys.settrace to capture line-by-line execution.
 */
const TRACER_CODE = `
import sys
import json

# Global trace storage
__algocanvas_traces__ = []
__algocanvas_code_start_line__ = 0

def __algocanvas_tracer__(frame, event, arg):
    """Trace function that captures each line execution."""
    # Only trace user code (skip tracer setup code)
    if frame.f_lineno <= __algocanvas_code_start_line__:
        return __algocanvas_tracer__
    
    # Adjust line number to account for tracer code offset
    adjusted_line = frame.f_lineno - __algocanvas_code_start_line__
    
    if event == 'line':
        # Capture local variables (skip private ones)
        locals_snapshot = {}
        for k, v in frame.f_locals.items():
            if not k.startswith('_'):
                try:
                    locals_snapshot[k] = repr(v)
                except:
                    locals_snapshot[k] = '<unable to repr>'
        
        __algocanvas_traces__.append({
            'stepId': len(__algocanvas_traces__),
            'lineNo': adjusted_line,
            'event': event,
            'locals': locals_snapshot
        })
    
    return __algocanvas_tracer__

def __algocanvas_get_traces__():
    """Return collected traces as JSON string."""
    return json.dumps(__algocanvas_traces__)

def __algocanvas_reset_traces__():
    """Clear all collected traces."""
    global __algocanvas_traces__
    __algocanvas_traces__ = []

# Enable the tracer
sys.settrace(__algocanvas_tracer__)
`;

/**
 * Get the number of lines in the tracer code (for line offset calculation)
 */
const TRACER_LINE_COUNT = TRACER_CODE.split('\n').length;

// =============================================================================
// LOADER
// =============================================================================

/**
 * Load Pyodide from CDN (cached after first load)
 */
export async function loadPyodideRuntime(): Promise<PyodideInterface> {
  if (pyodideInstance) {
    return pyodideInstance;
  }
  
  if (loadingPromise) {
    return loadingPromise;
  }
  
  loadingPromise = (async () => {
    if (!window.loadPyodide) {
      await loadPyodideScript();
    }
    
    if (!window.loadPyodide) {
      throw new Error('Failed to load Pyodide script');
    }
    
    const pyodide = await window.loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/',
    });
    
    pyodideInstance = pyodide;
    return pyodide;
  })();
  
  return loadingPromise;
}

function loadPyodideScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Pyodide script'));
    document.head.appendChild(script);
  });
}

// =============================================================================
// EXECUTION RESULT TYPES
// =============================================================================

export interface ExecutionResult {
  success: boolean;
  output: string[];
  error: string | null;
  executionTime: number;
  traces: TraceStep[];
}

// =============================================================================
// EXECUTION
// =============================================================================

/**
 * Execute Python code with tracing and capture output + traces
 */
export async function runPythonCode(
  code: string,
  onOutput?: (line: string) => void
): Promise<ExecutionResult> {
  const startTime = performance.now();
  const output: string[] = [];
  let traces: TraceStep[] = [];
  
  try {
    const pyodide = await loadPyodideRuntime();
    
    // Capture stdout
    pyodide.setStdout({
      batched: (msg: string) => {
        output.push(msg);
        onOutput?.(msg);
      },
    });
    
    // Capture stderr
    pyodide.setStderr({
      batched: (msg: string) => {
        output.push(`[stderr] ${msg}`);
        onOutput?.(`[stderr] ${msg}`);
      },
    });
    
    // Build instrumented code with tracer
    const instrumentedCode = `
${TRACER_CODE}
__algocanvas_code_start_line__ = ${TRACER_LINE_COUNT}
__algocanvas_reset_traces__()

# --- User Code Start ---
${code}
# --- User Code End ---

sys.settrace(None)  # Disable tracer after execution
`;
    
    // Run the instrumented code
    await pyodide.runPythonAsync(instrumentedCode);
    
    // Extract traces
    try {
      const tracesJson = pyodide.runPython('__algocanvas_get_traces__()') as string;
      traces = JSON.parse(tracesJson) as TraceStep[];
    } catch (e) {
      console.warn('Failed to extract traces:', e);
    }
    
    return {
      success: true,
      output,
      error: null,
      executionTime: performance.now() - startTime,
      traces,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    
    return {
      success: false,
      output,
      error: errorMessage,
      executionTime: performance.now() - startTime,
      traces: [],
    };
  }
}

/**
 * Execute Python code WITHOUT tracing (faster, for simple runs)
 */
export async function runPythonCodeSimple(
  code: string,
  onOutput?: (line: string) => void
): Promise<Omit<ExecutionResult, 'traces'>> {
  const startTime = performance.now();
  const output: string[] = [];
  
  try {
    const pyodide = await loadPyodideRuntime();
    
    pyodide.setStdout({
      batched: (msg: string) => {
        output.push(msg);
        onOutput?.(msg);
      },
    });
    
    pyodide.setStderr({
      batched: (msg: string) => {
        output.push(`[stderr] ${msg}`);
        onOutput?.(`[stderr] ${msg}`);
      },
    });
    
    await pyodide.runPythonAsync(code);
    
    return {
      success: true,
      output,
      error: null,
      executionTime: performance.now() - startTime,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    
    return {
      success: false,
      output,
      error: errorMessage,
      executionTime: performance.now() - startTime,
    };
  }
}

// =============================================================================
// STATUS
// =============================================================================

export function isPyodideLoaded(): boolean {
  return pyodideInstance !== null;
}

export function isPyodideLoading(): boolean {
  return loadingPromise !== null && pyodideInstance === null;
}
