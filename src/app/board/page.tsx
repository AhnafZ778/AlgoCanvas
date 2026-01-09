'use client';

/**
 * Board Page - Main Canvas Route
 * 
 * Entry point for the AlgoCanvas board at /board
 */

import { useEffect } from 'react';
import { Canvas } from '@/components/board/Canvas';
import { Toolbar } from '@/components/board/Toolbar';
import { useCanvasStore, generateId } from '@/store/useCanvasStore';
import type { VariableNode, ClassNode } from '@/types/canvas';

export default function BoardPage() {
  const addElement = useCanvasStore((state) => state.addElement);
  
  // Add demo elements on mount
  useEffect(() => {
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
    
    // Demo Class Node
    const classNode: ClassNode = {
      id: generateId('class'),
      type: 'class',
      x: 300,
      y: 100,
      width: 200,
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
    addElement(classNode);
  }, [addElement]);
  
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f0f1a]">
      {/* Canvas takes full viewport */}
      <Canvas className="absolute inset-0" />
      
      {/* Toolbar overlay */}
      <Toolbar />
      
      {/* Top bar */}
      <header className="absolute top-0 left-0 right-0 h-12 bg-[#1a1a2e]/90 backdrop-blur-sm border-b border-white/10 flex items-center px-4 z-10">
        <h1 className="text-white font-semibold text-lg">
          <span className="text-blue-400">Algo</span>Canvas
        </h1>
        <span className="ml-4 text-xs text-gray-500 font-mono">
          Phase 1 • The Foundation
        </span>
      </header>
    </div>
  );
}
