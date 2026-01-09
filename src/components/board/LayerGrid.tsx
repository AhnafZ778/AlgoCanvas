'use client';

/**
 * LayerGrid - Infinite Grid Background
 * 
 * A custom Konva Shape that draws an infinite grid.
 * The grid redraws based on viewport offset so the user never "runs out" of grid.
 */

import React, { useMemo } from 'react';
import { Shape } from 'react-konva';
import type Konva from 'konva';
import type { Context } from 'konva/lib/Context';

import { GRID_SIZE } from '@/store/useCanvasStore';

// =============================================================================
// TYPES
// =============================================================================

interface LayerGridProps {
  width: number;
  height: number;
  stageX: number;
  stageY: number;
  scale: number;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const GRID_COLOR_MINOR = 'rgba(255, 255, 255, 0.05)';
const GRID_COLOR_MAJOR = 'rgba(255, 255, 255, 0.12)';
const MAJOR_GRID_MULTIPLIER = 5; // Every 5th line is major

// =============================================================================
// COMPONENT
// =============================================================================

export function LayerGrid({ width, height, stageX, stageY, scale }: LayerGridProps) {
  // Calculate grid parameters based on viewport
  const gridParams = useMemo(() => {
    // Adaptive grid size based on zoom level
    let effectiveGridSize = GRID_SIZE;
    
    // At very low zoom, increase grid spacing to reduce visual noise
    if (scale < 0.5) {
      effectiveGridSize = GRID_SIZE * 2;
    }
    if (scale < 0.25) {
      effectiveGridSize = GRID_SIZE * 4;
    }
    
    // At very high zoom, show finer grid
    if (scale > 2) {
      effectiveGridSize = GRID_SIZE / 2;
    }
    
    const scaledGridSize = effectiveGridSize * scale;
    
    // Calculate the visible area in world coordinates
    const startX = Math.floor(-stageX / scaledGridSize) * scaledGridSize;
    const startY = Math.floor(-stageY / scaledGridSize) * scaledGridSize;
    const endX = startX + width + scaledGridSize * 2;
    const endY = startY + height + scaledGridSize * 2;
    
    return {
      scaledGridSize,
      effectiveGridSize,
      startX,
      startY,
      endX,
      endY,
    };
  }, [width, height, stageX, stageY, scale]);

  // Draw function for the grid
  const drawGrid = (context: Context, shape: Konva.Shape) => {
    const { scaledGridSize, startX, startY, endX, endY } = gridParams;
    const majorStep = scaledGridSize * MAJOR_GRID_MULTIPLIER;
    
    const ctx = context._context;
    ctx.save();
    
    // Reset transform since we're drawing in screen space
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    
    // Draw minor grid lines (vertical)
    ctx.beginPath();
    ctx.strokeStyle = GRID_COLOR_MINOR;
    ctx.lineWidth = 1;
    
    for (let x = startX; x < endX; x += scaledGridSize) {
      const screenX = x + stageX;
      // Skip if this is a major line
      if (Math.abs((x / scaledGridSize) % MAJOR_GRID_MULTIPLIER) < 0.01) continue;
      ctx.moveTo(screenX, 0);
      ctx.lineTo(screenX, height);
    }
    
    // Draw minor grid lines (horizontal)
    for (let y = startY; y < endY; y += scaledGridSize) {
      const screenY = y + stageY;
      // Skip if this is a major line
      if (Math.abs((y / scaledGridSize) % MAJOR_GRID_MULTIPLIER) < 0.01) continue;
      ctx.moveTo(0, screenY);
      ctx.lineTo(width, screenY);
    }
    ctx.stroke();
    
    // Draw major grid lines (vertical)
    ctx.beginPath();
    ctx.strokeStyle = GRID_COLOR_MAJOR;
    ctx.lineWidth = 1;
    
    const majorStartX = Math.floor(startX / majorStep) * majorStep;
    const majorStartY = Math.floor(startY / majorStep) * majorStep;
    
    for (let x = majorStartX; x < endX; x += majorStep) {
      const screenX = x + stageX;
      ctx.moveTo(screenX, 0);
      ctx.lineTo(screenX, height);
    }
    
    // Draw major grid lines (horizontal)
    for (let y = majorStartY; y < endY; y += majorStep) {
      const screenY = y + stageY;
      ctx.moveTo(0, screenY);
      ctx.lineTo(width, screenY);
    }
    ctx.stroke();
    
    ctx.restore();
    
    // Fill the shape bounds for Konva hit detection
    context.fillStrokeShape(shape);
  };

  return (
    <Shape
      sceneFunc={drawGrid}
      listening={false}
      perfectDrawEnabled={false}
    />
  );
}

export default LayerGrid;
