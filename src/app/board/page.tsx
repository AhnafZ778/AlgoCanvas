'use client';

/**
 * Board Page - Main Canvas Route
 * 
 * Entry point for the AlgoCanvas board at /board
 * Implements split layout: Canvas (left) + CodePanel (right)
 * Real-time collaboration via Yjs
 */

import { useEffect, useState, useMemo } from 'react';
import { Canvas } from '@/components/board/Canvas';
import { Toolbar } from '@/components/board/Toolbar';
import { PlaybackControls } from '@/components/board/PlaybackControls';
import { CodePanel } from '@/components/editor/CodePanel';
import { useCanvasStore, generateId } from '@/store/useCanvasStore';
import { useYjsSync } from '@/hooks/useYjsSync';
import type { VariableNode, ClassNode } from '@/types/canvas';
import { Users, Wifi, WifiOff } from 'lucide-react';

// =============================================================================
// CONSTANTS
// =============================================================================

const CODE_PANEL_WIDTH = 400;

// Generate a random room ID or use from URL
function getRoomId(): string {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get('room');
    if (roomFromUrl) return roomFromUrl;
  }
  // Default room for demo
  return 'demo';
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function BoardPage() {
  const [showCodePanel, setShowCodePanel] = useState(true);
  const [roomId] = useState(getRoomId);
  
  const addElement = useCanvasStore((state) => state.addElement);
  const elements = useCanvasStore((state) => state.elements);
  
  // Initialize Yjs sync
  const { isConnected, users, localUser } = useYjsSync({
    roomId,
    enabled: true,
  });
  
  // Add demo elements on mount (only once, and only if room is empty)
  useEffect(() => {
    // Small delay to let Yjs sync first
    const timer = setTimeout(() => {
      // Check if elements already exist (from Yjs or local)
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
    }, 500);
    
    return () => clearTimeout(timer);
  }, [addElement, elements.size]);
  
  // Room share URL
  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/board?room=${roomId}`;
  }, [roomId]);
  
  const copyShareLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    // Could add toast notification here
  };
  
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f0f1a] flex flex-col">
      {/* Top bar */}
      <header className="h-12 bg-[#1a1a2e]/95 backdrop-blur-sm border-b border-white/10 flex items-center justify-between px-4 z-20 shrink-0">
        <div className="flex items-center">
          <h1 className="text-white font-semibold text-lg">
            <span className="text-blue-400">Algo</span>Canvas
          </h1>
          <span className="ml-4 text-xs text-gray-500 font-mono">
            Phase 5 • Visualization
          </span>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Connection status */}
          <div className="flex items-center gap-2 px-2 py-1 rounded bg-white/5">
            {isConnected ? (
              <Wifi size={14} className="text-green-400" />
            ) : (
              <WifiOff size={14} className="text-red-400" />
            )}
            <span className="text-xs text-gray-400">
              {isConnected ? 'Connected' : 'Connecting...'}
            </span>
          </div>
          
          {/* Users count */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/5">
            <Users size={14} className="text-gray-400" />
            <span className="text-xs text-gray-400">
              {users.length || 1}
            </span>
          </div>
          
          {/* Room ID / Share */}
          <button
            onClick={copyShareLink}
            className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 transition-colors"
            title="Copy share link"
          >
            <span className="text-xs text-gray-400 font-mono">
              Room: {roomId}
            </span>
          </button>
          
          {/* User avatar */}
          {localUser && (
            <div 
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ backgroundColor: localUser.color }}
              title={localUser.name}
            >
              {localUser.name.charAt(0)}
            </div>
          )}
          
          {/* Code panel toggle */}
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
          
          {/* Playback controls (appears after execution with traces) */}
          <PlaybackControls />
        </div>
        
        {/* Code Panel (right side) */}
        {showCodePanel && (
          <CodePanel width={CODE_PANEL_WIDTH} />
        )}
      </div>
    </div>
  );
}
