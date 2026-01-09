'use client';

/**
 * Toolbar - Tool Selection Overlay
 * 
 * HTML overlay positioned over the canvas for tool selection.
 * Uses Lucide icons for visual clarity.
 */

import React from 'react';
import {
  MousePointer2,
  Hand,
  Square,
  Circle,
  Variable,
  Box,
  ArrowRight,
} from 'lucide-react';

import { useCanvasStore } from '@/store/useCanvasStore';
import type { ToolType } from '@/types/canvas';

// =============================================================================
// TYPES
// =============================================================================

interface ToolButtonProps {
  tool: ToolType;
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}

// =============================================================================
// TOOL BUTTON
// =============================================================================

function ToolButton({ icon, label, isActive, onClick }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`
        w-10 h-10 flex items-center justify-center rounded-lg
        transition-all duration-150 ease-out
        ${isActive 
          ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' 
          : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
        }
      `}
    >
      {icon}
    </button>
  );
}

// =============================================================================
// TOOLBAR COMPONENT
// =============================================================================

export function Toolbar() {
  const tool = useCanvasStore((state) => state.tool);
  const setTool = useCanvasStore((state) => state.setTool);
  const resetViewport = useCanvasStore((state) => state.resetViewport);

  const tools: { type: ToolType; icon: React.ReactNode; label: string }[] = [
    { type: 'select', icon: <MousePointer2 size={18} />, label: 'Select (V)' },
    { type: 'hand', icon: <Hand size={18} />, label: 'Pan (H)' },
    { type: 'rect', icon: <Square size={18} />, label: 'Rectangle (R)' },
    { type: 'circle', icon: <Circle size={18} />, label: 'Circle (C)' },
    { type: 'variable', icon: <Variable size={18} />, label: 'Variable Node' },
    { type: 'class', icon: <Box size={18} />, label: 'Class Node' },
    { type: 'connector', icon: <ArrowRight size={18} />, label: 'Connector' },
  ];

  return (
    <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20">
      <div className="flex flex-col gap-1 p-2 bg-[#1a1a2e]/95 backdrop-blur-sm rounded-xl border border-white/10 shadow-xl">
        {tools.map((t) => (
          <ToolButton
            key={t.type}
            tool={t.type}
            icon={t.icon}
            label={t.label}
            isActive={tool === t.type}
            onClick={() => setTool(t.type)}
          />
        ))}
        
        {/* Divider */}
        <div className="w-full h-px bg-white/10 my-1" />
        
        {/* Reset viewport button */}
        <button
          onClick={resetViewport}
          title="Reset View"
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-all text-xs font-mono"
        >
          1:1
        </button>
      </div>
    </div>
  );
}

export default Toolbar;
