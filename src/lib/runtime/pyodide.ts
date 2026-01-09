/**
 * AlgoCanvas - Pyodide Runtime
 * 
 * Loads and manages Pyodide (Python in WebAssembly).
 * Pyodide is loaded from CDN on first execution (~10MB download).
 */

// Pyodide types
interface PyodideInterface {
  runPython: (code: string) => unknown;
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackage: (packages: string | string[]) => Promise<void>;
  globals: Map<string, unknown>;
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
// LOADER
// =============================================================================

/**
 * Load Pyodide from CDN (cached after first load)
 */
export async function loadPyodideRuntime(): Promise<PyodideInterface> {
  // Return cached instance
  if (pyodideInstance) {
    return pyodideInstance;
  }
  
  // Return existing loading promise to prevent duplicate loads
  if (loadingPromise) {
    return loadingPromise;
  }
  
  loadingPromise = (async () => {
    // Load Pyodide script from CDN if not already loaded
    if (!window.loadPyodide) {
      await loadPyodideScript();
    }
    
    if (!window.loadPyodide) {
      throw new Error('Failed to load Pyodide script');
    }
    
    // Initialize Pyodide
    const pyodide = await window.loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/',
    });
    
    pyodideInstance = pyodide;
    return pyodide;
  })();
  
  return loadingPromise;
}

/**
 * Load the Pyodide script from CDN
 */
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
// EXECUTION
// =============================================================================

export interface ExecutionResult {
  success: boolean;
  output: string[];
  error: string | null;
  executionTime: number;
}

/**
 * Execute Python code and capture output
 */
export async function runPythonCode(
  code: string,
  onOutput?: (line: string) => void
): Promise<ExecutionResult> {
  const startTime = performance.now();
  const output: string[] = [];
  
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
    
    // Run the code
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

/**
 * Check if Pyodide is currently loaded
 */
export function isPyodideLoaded(): boolean {
  return pyodideInstance !== null;
}

/**
 * Check if Pyodide is currently loading
 */
export function isPyodideLoading(): boolean {
  return loadingPromise !== null && pyodideInstance === null;
}
