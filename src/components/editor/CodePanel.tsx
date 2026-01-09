'use client';

/**
 * CodePanel - Monaco Editor Wrapper
 * 
 * Displays generated Python code from canvas elements.
 * Executes code using Pyodide (Python in WebAssembly).
 */

import React, { useEffect, useMemo } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import { Play, Square, RotateCcw, Copy, Check, Loader2 } from 'lucide-react';

import { useCanvasStore } from '@/store/useCanvasStore';
import { useExecutionStore } from '@/store/useExecutionStore';
import { transpileToCode } from '@/lib/ast/transpiler';

// Configure Monaco to use stable CDN version without problematic dependencies
loader.config({
  paths: {
    vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs',
  },
});

// =============================================================================
// TYPES
// =============================================================================

interface CodePanelProps {
  /** Width of the panel in pixels */
  width?: number;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function CodePanel({ width = 400 }: CodePanelProps) {
  const [copied, setCopied] = React.useState(false);
  
  // Canvas state
  const elements = useCanvasStore((state) => state.elements);
  
  // Execution state
  const generatedCode = useExecutionStore((state) => state.generatedCode);
  const setGeneratedCode = useExecutionStore((state) => state.setGeneratedCode);
  const output = useExecutionStore((state) => state.output);
  const error = useExecutionStore((state) => state.error);
  const isRunning = useExecutionStore((state) => state.isRunning);
  const isLoading = useExecutionStore((state) => state.isLoading);
  const clearOutput = useExecutionStore((state) => state.clearOutput);
  const executeCode = useExecutionStore((state) => state.executeCode);
  
  // Regenerate code when elements change
  const elementsArray = useMemo(
    () => Array.from(elements.values()),
    [elements]
  );
  
  useEffect(() => {
    const code = transpileToCode(elementsArray);
    setGeneratedCode(code);
  }, [elementsArray, setGeneratedCode]);
  
  // Copy to clipboard
  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  // Run code
  const handleRun = () => {
    if (isRunning) return;
    executeCode();
  };
  
  return (
    <div 
      className="flex flex-col h-full bg-[#1e1e2e] border-l border-white/10"
      style={{ width }}
    >
      {/* Header */}
      <div className="flex items-center justify-between h-10 px-3 bg-[#1a1a2e] border-b border-white/10">
        <span className="text-sm font-medium text-gray-300">
          Generated Code
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            title="Copy code"
            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
          </button>
          <button
            onClick={handleRun}
            disabled={isRunning}
            title={isRunning ? 'Running...' : 'Run code'}
            className={`p-1.5 rounded transition-colors flex items-center gap-1 ${
              isRunning 
                ? 'bg-green-500/20 text-green-400 cursor-not-allowed' 
                : 'hover:bg-green-500/20 text-gray-400 hover:text-green-400'
            }`}
          >
            {isRunning ? (
              isLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Square size={14} className="fill-current" />
              )
            ) : (
              <Play size={14} />
            )}
          </button>
        </div>
      </div>
      
      {/* Monaco Editor */}
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          language="python"
          theme="vs-dark"
          value={generatedCode}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'var(--font-geist-mono), monospace',
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            padding: { top: 12 },
            renderLineHighlight: 'none',
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            scrollbar: {
              vertical: 'auto',
              horizontal: 'hidden',
            },
          }}
        />
      </div>
      
      {/* Output Console */}
      <div className="h-40 border-t border-white/10 flex flex-col">
        <div className="flex items-center justify-between h-8 px-3 bg-[#1a1a2e] shrink-0">
          <span className="text-xs font-medium text-gray-400">Console</span>
          <button
            onClick={clearOutput}
            title="Clear output"
            className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white transition-colors"
          >
            <RotateCcw size={12} />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-2 font-mono text-xs">
          {output.length === 0 && !error ? (
            <span className="text-gray-600">
              # Click the ▶ button to run the code
            </span>
          ) : (
            <>
              {output.map((line, i) => (
                <div 
                  key={i} 
                  className={`whitespace-pre-wrap ${
                    line.startsWith('[stderr]') 
                      ? 'text-yellow-400' 
                      : line.startsWith('⏳') 
                        ? 'text-blue-400'
                        : line.startsWith('✅')
                          ? 'text-green-400'
                          : 'text-gray-300'
                  }`}
                >
                  {line}
                </div>
              ))}
              {error && (
                <div className="text-red-400 mt-2 whitespace-pre-wrap">
                  ❌ Error: {error}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CodePanel;
