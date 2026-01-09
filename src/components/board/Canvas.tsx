'use client';

/**
 * AlgoCanvas - Main Canvas Component
 * 
 * The core infinite canvas using React-Konva.
 * 
 * Features:
 * - Infinite pan (drag with middle mouse or hand tool)
 * - Zoom to cursor (mouse wheel)
 * - Infinite grid background
 * - Element rendering via ShapeRenderer
 */

import React, { useCallback, useRef, useEffect, useState } from 'react';
import { Stage, Layer } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type Konva from 'konva';

import { useCanvasStore, createTransientState, type TransientState } from '@/store/useCanvasStore';
import { usePlaybackStore } from '@/store/usePlaybackStore';
import { LayerGrid } from './LayerGrid';
import { ShapeRenderer } from './ShapeRenderer';

// =============================================================================
// TYPES
// =============================================================================

interface CanvasProps {
  /** Optional className for the container */
  className?: string;
}

// =============================================================================
// CANVAS COMPONENT
// =============================================================================

export function Canvas({ className }: CanvasProps) {
  // ---------------------------------------------------------------------------
  // STATE & REFS
  // ---------------------------------------------------------------------------
  
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const transientRef = useRef<TransientState>(createTransientState());
  
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  // Zustand store
  const stage = useCanvasStore((state) => state.stage);
  const elements = useCanvasStore((state) => state.elements);
  const tool = useCanvasStore((state) => state.tool);
  const selectedIds = useCanvasStore((state) => state.selectedIds);
  
  const setStage = useCanvasStore((state) => state.setStage);
  const zoomToPoint = useCanvasStore((state) => state.zoomToPoint);
  const selectElement = useCanvasStore((state) => state.selectElement);
  const deselectAll = useCanvasStore((state) => state.deselectAll);
  
  // Playback store for highlighting during execution
  // Need to select primitive values for proper reactivity
  const currentStep = usePlaybackStore((state) => state.currentStep);
  const traces = usePlaybackStore((state) => state.traces);
  const lineToElement = usePlaybackStore((state) => state.lineToElement);
  
  // Compute highlighted element ID from playback state
  const highlightedElementId = React.useMemo(() => {
    const trace = traces[currentStep];
    if (!trace) return null;
    return lineToElement.get(trace.lineNo) ?? null;
  }, [traces, currentStep, lineToElement]);

  // ---------------------------------------------------------------------------
  // RESIZE HANDLING
  // ---------------------------------------------------------------------------
  
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      setDimensions({
        width: container.offsetWidth,
        height: container.offsetHeight,
      });
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(updateDimensions);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  // ---------------------------------------------------------------------------
  // WHEEL HANDLER (Zoom)
  // ---------------------------------------------------------------------------
  
  const handleWheel = useCallback(
    (e: KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      
      const stageNode = stageRef.current;
      if (!stageNode) return;

      const pointer = stageNode.getPointerPosition();
      if (!pointer) return;

      zoomToPoint(pointer, e.evt.deltaY);
    },
    [zoomToPoint]
  );

  // ---------------------------------------------------------------------------
  // MOUSE HANDLERS (Pan)
  // ---------------------------------------------------------------------------
  
  const handleMouseDown = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      // Middle mouse button (1) or hand tool enables panning
      const isMiddleMouse = e.evt.button === 1;
      const isHandTool = tool === 'hand';
      
      if (isMiddleMouse || isHandTool) {
        transientRef.current.isPanning = true;
        transientRef.current.lastPointerPos = {
          x: e.evt.clientX,
          y: e.evt.clientY,
        };
        return;
      }

      // Click on empty canvas = deselect
      if (e.target === stageRef.current) {
        deselectAll();
      }
    },
    [tool, deselectAll]
  );

  const handleMouseMove = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      if (!transientRef.current.isPanning) return;

      const dx = e.evt.clientX - transientRef.current.lastPointerPos.x;
      const dy = e.evt.clientY - transientRef.current.lastPointerPos.y;

      transientRef.current.lastPointerPos = {
        x: e.evt.clientX,
        y: e.evt.clientY,
      };

      setStage({
        x: stage.x + dx,
        y: stage.y + dy,
      });
    },
    [stage.x, stage.y, setStage]
  );

  const handleMouseUp = useCallback(() => {
    transientRef.current.isPanning = false;
    transientRef.current.isDragging = false;
  }, []);

  // ---------------------------------------------------------------------------
  // ELEMENT HANDLERS
  // ---------------------------------------------------------------------------
  
  const handleElementClick = useCallback(
    (id: string, e: KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true; // Prevent stage click
      const addToSelection = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
      selectElement(id, addToSelection);
    },
    [selectElement]
  );

  const handleElementDragStart = useCallback(
    (id: string, e: KonvaEventObject<DragEvent>) => {
      e.cancelBubble = true;
      // Select the element when dragging starts
      if (!selectedIds.has(id)) {
        selectElement(id);
      }
    },
    [selectedIds, selectElement]
  );

  const handleElementDragEnd = useCallback(
    (id: string, e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const updateElement = useCanvasStore.getState().updateElement;
      updateElement(id, {
        x: node.x(),
        y: node.y(),
      });
    },
    []
  );

  // ---------------------------------------------------------------------------
  // CURSOR STYLE
  // ---------------------------------------------------------------------------
  
  const getCursorStyle = (): string => {
    if (transientRef.current.isPanning) return 'grabbing';
    if (tool === 'hand') return 'grab';
    if (tool === 'select') return 'default';
    return 'crosshair';
  };

  // ---------------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------------
  
  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: getCursorStyle(),
        backgroundColor: '#1a1a2e',
      }}
    >
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Stage
          ref={stageRef}
          width={dimensions.width}
          height={dimensions.height}
          x={stage.x}
          y={stage.y}
          scaleX={stage.scale}
          scaleY={stage.scale}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Background Grid Layer */}
          <Layer listening={false}>
            <LayerGrid
              width={dimensions.width}
              height={dimensions.height}
              stageX={stage.x}
              stageY={stage.y}
              scale={stage.scale}
            />
          </Layer>

          {/* Elements Layer */}
          <Layer>
            {Array.from(elements.values()).map((element) => (
              <ShapeRenderer
                key={element.id}
                element={element}
                isSelected={selectedIds.has(element.id)}
                isHighlighted={highlightedElementId === element.id}
                isDraggable={tool === 'select'}
                onClick={(e) => handleElementClick(element.id, e)}
                onDragStart={(e) => handleElementDragStart(element.id, e)}
                onDragEnd={(e) => handleElementDragEnd(element.id, e)}
              />
            ))}
          </Layer>
        </Stage>
      )}
    </div>
  );
}

export default Canvas;
