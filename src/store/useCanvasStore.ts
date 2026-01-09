/**
 * AlgoCanvas - Canvas Store
 * 
 * Zustand store managing:
 * - Stage state (zoom, pan)
 * - Canvas elements (using Map for O(1) lookups)
 * - Selection state
 * - Active tool
 * 
 * Uses transient updates (refs) for high-frequency events like dragging/zooming.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { enableMapSet } from 'immer';
import type { CanvasElement, StageState, ToolType } from '@/types/canvas';

// Enable Map and Set support for Immer
enableMapSet();

// =============================================================================
// CONSTANTS
// =============================================================================

/** Minimum zoom scale */
export const MIN_SCALE = 0.1;

/** Maximum zoom scale */
export const MAX_SCALE = 50;

/** Zoom sensitivity factor */
export const ZOOM_SENSITIVITY = 1.1;

/** Grid snap size in pixels */
export const GRID_SIZE = 20;

// =============================================================================
// STORE TYPES
// =============================================================================

interface CanvasState {
  // Viewport state
  stage: StageState;
  
  // Elements stored in a Map for O(1) lookups
  elements: Map<string, CanvasElement>;
  
  // Selection
  selectedIds: Set<string>;
  
  // Active tool
  tool: ToolType;
}

interface CanvasActions {
  // Stage actions
  setStage: (stage: Partial<StageState>) => void;
  zoomToPoint: (pointer: { x: number; y: number }, deltaY: number) => void;
  resetViewport: () => void;
  
  // Element actions
  addElement: (element: CanvasElement) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  removeElement: (id: string) => void;
  clearElements: () => void;
  setElements: (elements: Map<string, CanvasElement>) => void; // For Yjs sync
  
  // Selection actions
  selectElement: (id: string, addToSelection?: boolean) => void;
  selectMultiple: (ids: string[]) => void;
  deselectAll: () => void;
  deleteSelected: () => void;
  
  // Tool actions
  setTool: (tool: ToolType) => void;
  
  // Utility getters
  getElementById: (id: string) => CanvasElement | undefined;
  getSelectedElements: () => CanvasElement[];
}

type CanvasStore = CanvasState & CanvasActions;

// =============================================================================
// INITIAL STATE
// =============================================================================

const initialState: CanvasState = {
  stage: {
    x: 0,
    y: 0,
    scale: 1,
  },
  elements: new Map(),
  selectedIds: new Set(),
  tool: 'select',
};

// =============================================================================
// STORE IMPLEMENTATION
// =============================================================================

export const useCanvasStore = create<CanvasStore>()(
  immer((set, get) => ({
    ...initialState,

    // =========================================================================
    // STAGE ACTIONS
    // =========================================================================

    setStage: (stageUpdate) => {
      set((state) => {
        Object.assign(state.stage, stageUpdate);
      });
    },

    /**
     * Zoom to cursor position
     * Math: newPos = pointer - (pointer - oldPos) * (newScale / oldScale)
     */
    zoomToPoint: (pointer, deltaY) => {
      set((state) => {
        const direction = deltaY > 0 ? -1 : 1;
        const factor = ZOOM_SENSITIVITY ** direction;
        const newScale = Math.min(
          MAX_SCALE,
          Math.max(MIN_SCALE, state.stage.scale * factor)
        );

        // Calculate new position to zoom toward cursor
        const mousePointTo = {
          x: (pointer.x - state.stage.x) / state.stage.scale,
          y: (pointer.y - state.stage.y) / state.stage.scale,
        };

        state.stage.scale = newScale;
        state.stage.x = pointer.x - mousePointTo.x * newScale;
        state.stage.y = pointer.y - mousePointTo.y * newScale;
      });
    },

    resetViewport: () => {
      set((state) => {
        state.stage = { x: 0, y: 0, scale: 1 };
      });
    },

    // =========================================================================
    // ELEMENT ACTIONS
    // =========================================================================

    addElement: (element) => {
      set((state) => {
        state.elements.set(element.id, element);
      });
    },

    updateElement: (id, updates) => {
      set((state) => {
        const element = state.elements.get(id);
        if (element) {
          // Merge updates while preserving type discriminator
          state.elements.set(id, { ...element, ...updates } as CanvasElement);
        }
      });
    },

    removeElement: (id) => {
      set((state) => {
        state.elements.delete(id);
        state.selectedIds.delete(id);
      });
    },

    clearElements: () => {
      set((state) => {
        state.elements.clear();
        state.selectedIds.clear();
      });
    },

    setElements: (newElements) => {
      set((state) => {
        state.elements = newElements;
      });
    },

    // =========================================================================
    // SELECTION ACTIONS
    // =========================================================================

    selectElement: (id, addToSelection = false) => {
      set((state) => {
        if (!addToSelection) {
          state.selectedIds.clear();
        }
        if (state.elements.has(id)) {
          state.selectedIds.add(id);
        }
      });
    },

    selectMultiple: (ids) => {
      set((state) => {
        state.selectedIds.clear();
        ids.forEach((id) => {
          if (state.elements.has(id)) {
            state.selectedIds.add(id);
          }
        });
      });
    },

    deselectAll: () => {
      set((state) => {
        state.selectedIds.clear();
      });
    },

    deleteSelected: () => {
      set((state) => {
        state.selectedIds.forEach((id) => {
          state.elements.delete(id);
        });
        state.selectedIds.clear();
      });
    },

    // =========================================================================
    // TOOL ACTIONS
    // =========================================================================

    setTool: (tool) => {
      set((state) => {
        state.tool = tool;
      });
    },

    // =========================================================================
    // UTILITY GETTERS
    // =========================================================================

    getElementById: (id) => {
      return get().elements.get(id);
    },

    getSelectedElements: () => {
      const { elements, selectedIds } = get();
      return Array.from(selectedIds)
        .map((id) => elements.get(id))
        .filter((el): el is CanvasElement => el !== undefined);
    },
  }))
);

// =============================================================================
// TRANSIENT STATE (Refs for high-frequency updates)
// =============================================================================

/**
 * Transient state for high-frequency updates (drag, pan).
 * These values are stored in refs to avoid triggering React re-renders.
 * 
 * Usage:
 * ```tsx
 * const transientRef = useRef(transientState);
 * // Update without re-render:
 * transientRef.current.isDragging = true;
 * ```
 */
export const createTransientState = () => ({
  isDragging: false,
  isPanning: false,
  dragStartPos: { x: 0, y: 0 },
  lastPointerPos: { x: 0, y: 0 },
});

export type TransientState = ReturnType<typeof createTransientState>;

// =============================================================================
// HELPER: Generate unique IDs
// =============================================================================

let idCounter = 0;

export function generateId(prefix = 'node'): string {
  idCounter += 1;
  return `${prefix}_${Date.now()}_${idCounter}`;
}
