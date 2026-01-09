/**
 * AlgoCanvas - Canvas Element Type Definitions
 *
 * Uses discriminated unions for type-safe canvas element handling.
 * All shapes are rendered via React-Konva (HTML5 Canvas).
 */

// =============================================================================
// BASE TYPES
// =============================================================================

/** Common properties shared by all canvas nodes */
export interface BaseNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  isLocked?: boolean;
  zIndex?: number;
}

/** Stage viewport state for zoom/pan */
export interface StageState {
  x: number;
  y: number;
  scale: number;
}

// =============================================================================
// VARIABLE NODE
// =============================================================================

/** Supported primitive data types for variables */
export type PrimitiveDataType = "string" | "number" | "boolean" | "null";

/** A variable node that holds a single value */
export interface VariableNode extends BaseNode {
  type: "variable";
  name: string;
  value: string | number | boolean | null;
  dataType: PrimitiveDataType;
  /** Visual color for the node (hex) */
  color?: string;
}

// =============================================================================
// CLASS NODE
// =============================================================================

/** A property definition within a class */
export interface ClassProperty {
  name: string;
  type: string;
  visibility: "public" | "private" | "protected";
  defaultValue?: string;
}

/** A method definition within a class */
export interface ClassMethod {
  name: string;
  parameters: string[];
  returnType: string;
  visibility: "public" | "private" | "protected";
}

/** A class node representing a UML-style class blueprint */
export interface ClassNode extends BaseNode {
  type: "class";
  name: string;
  properties: ClassProperty[];
  methods: ClassMethod[];
  /** Visual color for the header (hex) */
  headerColor?: string;
}

// =============================================================================
// CONNECTOR EDGE
// =============================================================================

/** Types of connections between nodes */
export type ConnectorType =
  | "pointer" // Reference/pointer assignment
  | "inheritance" // Class extends class
  | "composition" // Class contains class
  | "flow"; // Control flow (for loops, conditions)

/** A connector edge representing a relationship between two nodes */
export interface ConnectorEdge extends BaseNode {
  type: "connector";
  sourceId: string;
  targetId: string;
  connectorType: ConnectorType;
  /** Control points for bezier curves */
  points?: number[];
  /** Label on the connector */
  label?: string;
}

// =============================================================================
// PRIMITIVE SHAPES (Future)
// =============================================================================

/** A simple rectangle shape */
export interface RectangleShape extends BaseNode {
  type: "rectangle";
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
}

/** A simple circle/ellipse shape */
export interface CircleShape extends BaseNode {
  type: "circle";
  radiusX: number;
  radiusY: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}

// =============================================================================
// SCOPE CONTAINERS (Future)
// =============================================================================

/** A scope container for functions/loops */
export interface ScopeContainer extends BaseNode {
  type: "scope";
  scopeType: "function" | "loop" | "conditional";
  name: string;
  /** IDs of nodes contained within this scope */
  childIds: string[];
  backgroundColor?: string;
}

// =============================================================================
// DISCRIMINATED UNION
// =============================================================================

/** All possible canvas elements - use discriminated union for type narrowing */
export type CanvasElement =
  | VariableNode
  | ClassNode
  | ConnectorEdge
  | RectangleShape
  | CircleShape
  | ScopeContainer;

/** Type guard for VariableNode */
export function isVariableNode(
  element: CanvasElement
): element is VariableNode {
  return element.type === "variable";
}

/** Type guard for ClassNode */
export function isClassNode(element: CanvasElement): element is ClassNode {
  return element.type === "class";
}

/** Type guard for ConnectorEdge */
export function isConnectorEdge(
  element: CanvasElement
): element is ConnectorEdge {
  return element.type === "connector";
}

// =============================================================================
// TOOL TYPES
// =============================================================================

/** Available tools in the toolbar */
export type ToolType =
  | "select" // Selection/move tool
  | "hand" // Pan tool (drag canvas)
  | "rect" // Draw rectangle
  | "circle" // Draw circle
  | "variable" // Create variable node
  | "class" // Create class node
  | "connector"; // Create connector

// =============================================================================
// EXECUTION STATE (For Python Tutor-like features)
// =============================================================================

/** A single execution frame for playback */
export interface ExecutionFrame {
  lineNumber: number;
  highlightedNodeIds: string[];
  variables: Record<string, unknown>;
  stdout: string;
}

/** Execution state for the runtime visualizer */
export interface ExecutionState {
  isRunning: boolean;
  currentFrameIndex: number;
  frames: ExecutionFrame[];
  error?: string;
}
