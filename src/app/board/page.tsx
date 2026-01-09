'use client';

/**
 * Board Page - Main Canvas Route
 * 
 * Entry point for the AlgoCanvas board at /board
 * Implements split layout: Canvas (left) + CodePanel (right)
 */

import { useEffect, useState } from 'react';
import { Canvas } from '@/components/board/Canvas';
import { Toolbar } from '@/components/board/Toolbar';
import { CodePanel } from '@/components/editor/CodePanel';
import { useCanvasStore, generateId } from '@/store/useCanvasStore';
import type { VariableNode, ClassNode } from '@/types/canvas';

// =============================================================================
// CONSTANTS
// =============================================================================

const HEADER_HEIGHT = 48; // 12 * 4 = 48px (h-12)
const CODE_PANEL_WIDTH = 400;

// =============================================================================
// COMPONENT
// =============================================================================

export default function BoardPage() {
  const [showCodePanel, setShowCodePanel] = useState(true);
  const addElement = useCanvasStore((state) => state.addElement);
  const elements = useCanvasStore((state) => state.elements);
  
  // Add demo elements on mount (only once)
  useEffect(() => {
    // Check if elements already exist to prevent duplicates
    if (elements.size > 0) return;
    
    // Demo Variable Node
    const variableNode: VariableNode = {
      id: generateId('var'),
      type: 'variable',
      x: 100,
      y: 100,
      width: 140,
      height: 70,
      name: 'counter',
      value: 42,
      dataType: 'number',
    };
    
    // Second variable for more interesting code
    const messageNode: VariableNode = {
      id: generateId('var'),
      type: 'variable',
      x: 100,
      y: 200,
      width: 160,
      height: 70,
      name: 'message',
      value: 'Hello World',
      dataType: 'string',
    };
    
    // Demo Class Node
    const classNode: ClassNode = {
      id: generateId('class'),
      type: 'class',
      x: 320,
      y: 100,
      width: 220,
      height: 180,
      name: 'LinkedNode',
      properties: [
        { name: 'value', type: 'any', visibility: 'public' },
        { name: 'next', type: 'Node | null', visibility: 'public' },
      ],
      methods: [
        { name: 'getValue', parameters: [], returnType: 'any', visibility: 'public' },
        { name: 'setNext', parameters: ['node'], returnType: 'void', visibility: 'public' },
      ],
    };
    
    addElement(variableNode);
    addElement(messageNode);
    addElement(classNode);
  }, [addElement, elements.size]);
  
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f0f1a] flex flex-col">
      {/* Top bar */}
      <header className="h-12 bg-[#1a1a2e]/95 backdrop-blur-sm border-b border-white/10 flex items-center justify-between px-4 z-20 shrink-0">
        <div className="flex items-center">
          <h1 className="text-white font-semibold text-lg">
            <span className="text-blue-400">Algo</span>Canvas
          </h1>
          <span className="ml-4 text-xs text-gray-500 font-mono">
            Phase 2 • The Bridge
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCodePanel(!showCodePanel)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              showCodePanel 
                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            {showCodePanel ? 'Hide Code' : 'Show Code'}
          </button>
        </div>
      </header>
      
      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Canvas area */}
        <div className="flex-1 relative">
          <Canvas className="absolute inset-0" />
          
          {/* Toolbar overlay */}
          <Toolbar />
        </div>
        
        {/* Code Panel (right side) */}
        {showCodePanel && (
          <CodePanel width={CODE_PANEL_WIDTH} />
        )}
      </div>
    </div>
  );
}
