'use client';

/**
 * ShapeRenderer - Factory Component for Canvas Elements
 * 
 * Renders canvas elements based on their type using discriminated union narrowing.
 * Each element type gets its own specialized renderer.
 */

import React, { useCallback } from 'react';
import { Group, Rect, Text, Circle, Line } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';

import type { CanvasElement } from '@/types/canvas';

// =============================================================================
// TYPES
// =============================================================================

interface ShapeRendererProps {
  element: CanvasElement;
  isSelected: boolean;
  isHighlighted?: boolean; // Glow effect during playback
  isDraggable?: boolean;
  onClick?: (e: KonvaEventObject<MouseEvent>) => void;
  onDragStart?: (e: KonvaEventObject<DragEvent>) => void;
  onDragMove?: (e: KonvaEventObject<DragEvent>) => void;
  onDragEnd?: (e: KonvaEventObject<DragEvent>) => void;
}

// =============================================================================
// STYLE CONSTANTS
// =============================================================================

const SELECTION_STROKE = '#4f9eff';
const SELECTION_STROKE_WIDTH = 2;
const VARIABLE_BG = '#2d3a4f';
const VARIABLE_HEADER = '#4f9eff';
const CLASS_HEADER = '#7c3aed';
const CLASS_BG = '#1e1e2e';
const TEXT_COLOR = '#e2e8f0';
const SECONDARY_TEXT = '#94a3b8';

// =============================================================================
// VARIABLE NODE RENDERER
// =============================================================================

interface VariableNodeRendererProps {
  element: Extract<CanvasElement, { type: 'variable' }>;
  isSelected: boolean;
}

function VariableNodeRenderer({ element, isSelected }: VariableNodeRendererProps) {
  const headerHeight = 24;
  const padding = 8;
  
  return (
    <Group>
      {/* Selection outline */}
      {isSelected && (
        <Rect
          x={-4}
          y={-4}
          width={element.width + 8}
          height={element.height + 8}
          stroke={SELECTION_STROKE}
          strokeWidth={SELECTION_STROKE_WIDTH}
          cornerRadius={8}
          dash={[5, 5]}
        />
      )}
      
      {/* Header bar */}
      <Rect
        width={element.width}
        height={headerHeight}
        fill={element.color ?? VARIABLE_HEADER}
        cornerRadius={[6, 6, 0, 0]}
      />
      
      {/* Body */}
      <Rect
        y={headerHeight}
        width={element.width}
        height={element.height - headerHeight}
        fill={VARIABLE_BG}
        cornerRadius={[0, 0, 6, 6]}
      />
      
      {/* Variable name */}
      <Text
        x={padding}
        y={4}
        text={element.name}
        fontSize={12}
        fontFamily="monospace"
        fontStyle="bold"
        fill="#ffffff"
      />
      
      {/* Data type badge */}
      <Text
        x={element.width - padding}
        y={4}
        text={element.dataType}
        fontSize={10}
        fontFamily="monospace"
        fill="rgba(255,255,255,0.7)"
        align="right"
        width={50}
        offsetX={50}
      />
      
      {/* Value */}
      <Text
        x={padding}
        y={headerHeight + padding}
        text={String(element.value ?? 'null')}
        fontSize={16}
        fontFamily="monospace"
        fill={TEXT_COLOR}
        width={element.width - padding * 2}
      />
    </Group>
  );
}

// =============================================================================
// CLASS NODE RENDERER
// =============================================================================

interface ClassNodeRendererProps {
  element: Extract<CanvasElement, { type: 'class' }>;
  isSelected: boolean;
}

function ClassNodeRenderer({ element, isSelected }: ClassNodeRendererProps) {
  const headerHeight = 28;
  const rowHeight = 20;
  const padding = 10;
  const dividerY = headerHeight + element.properties.length * rowHeight + padding;
  
  return (
    <Group>
      {/* Selection outline */}
      {isSelected && (
        <Rect
          x={-4}
          y={-4}
          width={element.width + 8}
          height={element.height + 8}
          stroke={SELECTION_STROKE}
          strokeWidth={SELECTION_STROKE_WIDTH}
          cornerRadius={8}
          dash={[5, 5]}
        />
      )}
      
      {/* Container */}
      <Rect
        width={element.width}
        height={element.height}
        fill={CLASS_BG}
        stroke="#3f3f5a"
        strokeWidth={1}
        cornerRadius={6}
      />
      
      {/* Header */}
      <Rect
        width={element.width}
        height={headerHeight}
        fill={element.headerColor ?? CLASS_HEADER}
        cornerRadius={[6, 6, 0, 0]}
      />
      
      {/* Class name */}
      <Text
        x={padding}
        y={6}
        text={element.name}
        fontSize={14}
        fontFamily="monospace"
        fontStyle="bold"
        fill="#ffffff"
      />
      
      {/* Properties */}
      {element.properties.map((prop, idx) => (
        <Text
          key={`prop-${idx}`}
          x={padding}
          y={headerHeight + padding + idx * rowHeight}
          text={`${prop.visibility === 'private' ? '-' : '+'} ${prop.name}: ${prop.type}`}
          fontSize={11}
          fontFamily="monospace"
          fill={SECONDARY_TEXT}
        />
      ))}
      
      {/* Divider line */}
      <Line
        points={[0, dividerY, element.width, dividerY]}
        stroke="#3f3f5a"
        strokeWidth={1}
      />
      
      {/* Methods */}
      {element.methods.map((method, idx) => (
        <Text
          key={`method-${idx}`}
          x={padding}
          y={dividerY + padding + idx * rowHeight}
          text={`${method.visibility === 'private' ? '-' : '+'} ${method.name}(): ${method.returnType}`}
          fontSize={11}
          fontFamily="monospace"
          fill={TEXT_COLOR}
        />
      ))}
    </Group>
  );
}

// =============================================================================
// RECTANGLE SHAPE RENDERER
// =============================================================================

interface RectangleRendererProps {
  element: Extract<CanvasElement, { type: 'rectangle' }>;
  isSelected: boolean;
}

function RectangleRenderer({ element, isSelected }: RectangleRendererProps) {
  return (
    <Group>
      {isSelected && (
        <Rect
          x={-4}
          y={-4}
          width={element.width + 8}
          height={element.height + 8}
          stroke={SELECTION_STROKE}
          strokeWidth={SELECTION_STROKE_WIDTH}
          dash={[5, 5]}
        />
      )}
      <Rect
        width={element.width}
        height={element.height}
        fill={element.fill ?? '#4a5568'}
        stroke={element.stroke ?? '#718096'}
        strokeWidth={element.strokeWidth ?? 1}
        cornerRadius={element.cornerRadius}
      />
    </Group>
  );
}

// =============================================================================
// CIRCLE SHAPE RENDERER
// =============================================================================

interface CircleRendererProps {
  element: Extract<CanvasElement, { type: 'circle' }>;
  isSelected: boolean;
}

function CircleRenderer({ element, isSelected }: CircleRendererProps) {
  return (
    <Group>
      {isSelected && (
        <Circle
          x={element.radiusX}
          y={element.radiusY}
          radiusX={element.radiusX + 4}
          radiusY={element.radiusY + 4}
          stroke={SELECTION_STROKE}
          strokeWidth={SELECTION_STROKE_WIDTH}
          dash={[5, 5]}
        />
      )}
      <Circle
        x={element.radiusX}
        y={element.radiusY}
        radiusX={element.radiusX}
        radiusY={element.radiusY}
        fill={element.fill ?? '#4a5568'}
        stroke={element.stroke ?? '#718096'}
        strokeWidth={element.strokeWidth ?? 1}
      />
    </Group>
  );
}

// =============================================================================
// CONNECTOR EDGE RENDERER
// =============================================================================

interface ConnectorRendererProps {
  element: Extract<CanvasElement, { type: 'connector' }>;
  isSelected: boolean;
}

function ConnectorRenderer({ element, isSelected }: ConnectorRendererProps) {
  // Default to a simple line if no points provided
  const points = element.points ?? [0, 0, 100, 100];
  
  return (
    <Group>
      <Line
        points={points}
        stroke={isSelected ? SELECTION_STROKE : '#64748b'}
        strokeWidth={isSelected ? 3 : 2}
        lineCap="round"
        lineJoin="round"
      />
      {/* Arrow head */}
      <Line
        points={[
          points[points.length - 2] - 10,
          points[points.length - 1] - 5,
          points[points.length - 2],
          points[points.length - 1],
          points[points.length - 2] - 10,
          points[points.length - 1] + 5,
        ]}
        stroke={isSelected ? SELECTION_STROKE : '#64748b'}
        strokeWidth={2}
        lineCap="round"
        lineJoin="round"
      />
    </Group>
  );
}

// =============================================================================
// SCOPE CONTAINER RENDERER
// =============================================================================

interface ScopeRendererProps {
  element: Extract<CanvasElement, { type: 'scope' }>;
  isSelected: boolean;
}

function ScopeRenderer({ element, isSelected }: ScopeRendererProps) {
  const scopeColors: Record<string, string> = {
    function: 'rgba(79, 158, 255, 0.1)',
    loop: 'rgba(124, 58, 237, 0.1)',
    conditional: 'rgba(245, 158, 11, 0.1)',
  };
  
  return (
    <Group>
      {isSelected && (
        <Rect
          x={-4}
          y={-4}
          width={element.width + 8}
          height={element.height + 8}
          stroke={SELECTION_STROKE}
          strokeWidth={SELECTION_STROKE_WIDTH}
          dash={[5, 5]}
          cornerRadius={12}
        />
      )}
      <Rect
        width={element.width}
        height={element.height}
        fill={element.backgroundColor ?? scopeColors[element.scopeType]}
        stroke="#3f3f5a"
        strokeWidth={1}
        cornerRadius={8}
        dash={[10, 5]}
      />
      <Text
        x={8}
        y={8}
        text={`${element.scopeType}: ${element.name}`}
        fontSize={12}
        fontFamily="monospace"
        fill={SECONDARY_TEXT}
      />
    </Group>
  );
}

// =============================================================================
// MAIN SHAPE RENDERER (Factory)
// =============================================================================

export function ShapeRenderer({ 
  element, 
  isSelected, 
  isHighlighted = false,
  isDraggable = true,
  onClick,
  onDragStart,
  onDragMove,
  onDragEnd,
}: ShapeRendererProps) {
  const handleClick = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      onClick?.(e);
    },
    [onClick]
  );

  const handleTap = useCallback(
    (e: KonvaEventObject<TouchEvent>) => {
      // Create a synthetic mouse event from touch event for consistent handling
      if (onClick) {
        // Cast to unknown first to bridge the type gap safely
        onClick(e as unknown as KonvaEventObject<MouseEvent>);
      }
    },
    [onClick]
  );

  // Use discriminated union narrowing
  const renderShape = () => {
    switch (element.type) {
      case 'variable':
        return <VariableNodeRenderer element={element} isSelected={isSelected} />;
      case 'class':
        return <ClassNodeRenderer element={element} isSelected={isSelected} />;
      case 'rectangle':
        return <RectangleRenderer element={element} isSelected={isSelected} />;
      case 'circle':
        return <CircleRenderer element={element} isSelected={isSelected} />;
      case 'connector':
        return <ConnectorRenderer element={element} isSelected={isSelected} />;
      case 'scope':
        return <ScopeRenderer element={element} isSelected={isSelected} />;
      default:
        // TypeScript will catch unhandled cases
        const _exhaustive: never = element;
        return null;
    }
  };

  // Get element dimensions for glow effect
  const width = 'width' in element ? element.width : 100;
  const height = 'height' in element ? element.height : 100;

  return (
    <Group
      x={element.x}
      y={element.y}
      draggable={isDraggable}
      onClick={handleClick}
      onTap={handleTap}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
    >
      {/* Highlight glow effect (appears during playback) */}
      {isHighlighted && (
        <Rect
          x={-8}
          y={-8}
          width={width + 16}
          height={height + 16}
          cornerRadius={12}
          fill="transparent"
          stroke="#ffd600"
          strokeWidth={3}
          shadowColor="#ffd600"
          shadowBlur={20}
          shadowOpacity={0.8}
        />
      )}
      {renderShape()}
    </Group>
  );
}

export default ShapeRenderer;
