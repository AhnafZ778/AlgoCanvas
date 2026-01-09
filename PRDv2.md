```markdown
# 📝 Product Requirements Document (PRD): AlgoCanvas

**Project Name:** AlgoCanvas  
**Version:** 1.0.0-Master  
**Status:** Ready for Development  
**Type:** Collaborative Visual Development Environment (CVDE) for Computer Science  

---

## 1. Executive Summary

**Vision:** To build the world's first "Living Whiteboard" for Computer Science education. AlgoCanvas bridges the gap between static diagramming tools (Miro, Excalidraw) and code execution environments (VS Code, Replit). It provides a bi-directional interface where drawing shapes generates backend code, and running code animates the shapes in real-time.

**Core Value Proposition:** * **For Teachers:** "Stop drawing static boxes. Draw actual data structures that run."
* **For Students:** "Don't just read code. See the memory pointers move."

**Target Audience:** * **Primary:** CS Professors, Bootcamp Instructors, Technical Content Creators.
* **Secondary:** Visual Learners, Junior Developers.

---

## 2. Technical Architecture & Stack

### 2.1 Core Technologies
| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 14+ (App Router)** | Hybrid rendering (Server for Auth/Dashboard, Client for Board). |
| **Language** | **TypeScript (Strict)** | Mandatory for maintaining the complex AST (Abstract Syntax Tree). |
| **Canvas Engine** | **React-Konva (Konva.js)** | High-performance 2D WebGL/Canvas wrapper. Handles 10,000+ nodes at 60FPS. **SVG is strictly prohibited** for the main board. |
| **State Management** | **Zustand** | Transient state updates (refs) to handle high-frequency 60Hz mouse movements without re-renders. |
| **Code Editor** | **Monaco Editor** | The engine powering VS Code. Provides IntelliSense, linting, and minimap. |
| **Runtime Engine** | **Pyodide (WebAssembly)** | Runs a full Python kernel inside the browser. Zero server latency, secure sandboxing. |
| **Collaboration** | **Yjs + Hocuspocus** | CRDT-based real-time sync. Handles conflict resolution automatically. |
| **Styling** | **Tailwind CSS** | Utility-first styling for the UI overlay. |

### 2.2 System Architecture Diagram
```mermaid
graph TD
    UserInput[User Input (Mouse/Keyboard)] --> CanvasUI[React-Konva Stage]
    UserInput --> CodeUI[Monaco Editor]
    
    CanvasUI -- Drag/Drop --> ZustandStore[Zustand Store (Local State)]
    CodeUI -- Typing --> ZustandStore
    
    ZustandStore -- Sync --> Yjs[Yjs CRDT Doc]
    Yjs -- WebSocket --> CollabServer[Hocuspocus Server]
    
    subgraph "The CS Brain"
        ZustandStore -- "Parse Shape" --> AST[Abstract Syntax Tree]
        AST -- "Generate" --> PythonCode[Python String]
        PythonCode -- "Execute" --> Pyodide[Pyodide WASM Worker]
        Pyodide -- "Trace Log" --> Visualizer[Trace Playback Engine]
        Visualizer -- "Update Props" --> CanvasUI
    end

```

---

## 3. Feature Specifications by Phase

### Phase 1: The Infinite Foundation (The Whiteboard)

**Objective:** A lag-free, infinite canvas that matches Miro/Excalidraw in feel.

* **3.1.1 Viewport Engine**
* **Infinite Panning:** User drags background to move viewport `{x, y}`.
* **Cursor-Based Zooming:** Zoom in/out (0.1x to 50x) focused strictly on the mouse pointer location.
* **Spatial Indexing:** Implement a **Quadtree**. Only render shapes strictly within the visible viewport bounds.


* **3.1.2 Rendering Layer**
* **Grid System:** Adaptive grid (lines fade in/out based on zoom level).
* **High-DPI Support:** Scale canvas for Retina displays.


* **3.1.3 Interaction Tools**
* **Selection:** Bounding box with 8-point resize handles.
* **Transformer:** Rotate and resize logic.
* **Key Bindings:** Spacebar (Hand Tool), V (Select), R (Rect), C (Circle).



### Phase 2: The CS "Smart" Components (The Logic)

**Objective:** Replace "dumb" shapes with "semantic" components that enforce CS rules.

* **3.2.1 The Semantic Library**
* **Variable Node:** Circle holding a primitive value. Color-coded by type (Blue=Int, Green=String, Orange=Bool).
* **Linked List Node:** Split rectangle `{ Data | Next }`. The "Next" port only accepts **one** outgoing connection.
* **Array Block:** Contiguous horizontal cells. Resizing right adds index `[n]`.
* **Scope Container:** Translucent container representing functions/loops. Items inside belong to that scope.


* **3.2.2 The Bi-Directional Bridge**
* **Draw-to-Code:**
* Trigger: User connects "Node A" to "Node B".
* Action: System parses relationship -> Updates AST -> Injects `node_a.next = node_b` into Monaco.


* **Code-to-Draw:**
* Trigger: User types `x = [1, 2, 3]`.
* Action: Parser detects list assignment -> Spawns `ArrayBlock` at `(0,0)` or next free space.





### Phase 3: The Runtime Visualizer (The Engine)

**Objective:** "Time-Travel Debugging" to visualize execution flow.

* **3.3.1 The Python Tracer**
* System injects a hidden `sys.settrace()` script before user code.
* Captures a **Snapshot** at every executed line:
* `Line Number`
* `Locals Dictionary` (e.g., `{'i': 5, 'curr': <Node 0x123>}`)
* `Heap State`




* **3.3.2 Playback Controls**
* **Timeline:** Scrubber slider to jump to Step X.
* **Controls:** Play, Pause, Step Forward, Step Back, Speed (0.5x, 1x, 2x).


* **3.3.3 Visual Updates**
* **Active Line:** Highlight the current line in Monaco Editor (Yellow background).
* **Active Shape:** Glow the corresponding shape on Canvas.
* **Memory Animations:**
* Value Change: Number counts up/down.
* Pointer Change: Arrow detaches and flies to new target.





### Phase 4: Collaboration (The Classroom)

**Objective:** Google Docs-style multiplayer editing.

* **3.4.1 State Synchronization**
* Use **Yjs** for shared state (Shapes, Code, Cursor positions).
* **Awareness Protocol:** Broadcast `{ cursor: {x, y}, name, color }` every 50ms.


* **3.4.2 Conflict Resolution**
* Last-write-wins (LWW) for simple property changes.
* List CRDT for code editing to allow concurrent typing without overwriting.



---

## 4. Data Models

### 4.1 The Canvas Element Schema (TypeScript)

```typescript
type ElementType = 'RECT' | 'CIRCLE' | 'CS_VARIABLE' | 'CS_ARRAY' | 'CS_LINKED_NODE';

interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  rotation?: number;
  
  // Visual Props
  width?: number;
  height?: number;
  fill: string;
  stroke: string;
  
  // CS Semantic Props (The Magic)
  variableName?: string;  // "myList"
  value?: any;            // [1, 2, 3]
  scopeId?: string;       // ID of parent container
  connections: {
    targetId: string;
    label: string;        // "next", "left", "right"
  }[];
}

```

### 4.2 The Trace Schema (Runtime)

```typescript
interface TraceStep {
  stepId: number;
  lineNo: number;
  event: 'call' | 'line' | 'return';
  stack: StackFrame[];
  heap: Record<string, any>; // Object ID -> Value
}

```

---

## 5. UI/UX Design Specifications

### 5.1 The Layout

* **Main Stage:** Full screen `100vw`, `100vh`.
* **Top Bar:**
* Left: Logo + Project Title.
* Center: "Room Code" (Click to Copy).
* Right: Run Button (Green Play Icon) + Speed Dropdown.


* **Floating Toolbar (Bottom Center):**
* Tools: `Select | Hand | Rect | Circle | Text | Arrow | [Code Block]`.
* Style: iOS-like dock, frosted glass blur `backdrop-blur-md`.


* **The "DevTools" Drawer (Right Side - Collapsible):**
* **Tab 1: Code.** Monaco Editor.
* **Tab 2: Memory.** Stack Frames visualization (Vertical list of active functions).
* **Tab 3: Console.** Stdout text output.



---

## 6. Implementation Roadmap

| Phase | Milestone | Key Deliverables |
| --- | --- | --- |
| **01** | **Foundation** | Next.js setup, Konva Canvas, Zoom/Pan, Zustand Store. |
| **02** | **The Editor** | Monaco Integration, "Variable" Shape, basic bidirectional text sync. |
| **03** | **Execution** | Pyodide integration, `sys.settrace` script, Play button. |
| **04** | **Visualization** | Timeline scrubber, Shape highlighting, Value animation. |
| **05** | **Multiplayer** | Yjs integration, Cursor broadcasting, Room sharing. |
| **06** | **Polish** | "Sketchy" style (Rough.js), Template Library (BST, Graph), Auth. |

---

## 7. Critical Technical Constraints (Guardrails)

1. **NO DOM Elements on Canvas:** Do not render React `<div>` components inside the canvas area. This will destroy performance. Everything must be a `<Konva.Shape>`.
2. **Strict Typing:** `any` is forbidden in the AST and State logic. Use discriminated unions for Shape types.
3. **Throttling:**
* Mouse Move Events: Throttle to 16ms (1 frame).
* Network Sync: Throttle to 50ms.
* Code Compilation: Debounce to 500ms (don't compile while user is typing fast).


4. **Sandbox Security:** Python code must run in the WebAssembly sandbox (Pyodide). Never send user code to a backend server for execution (security risk + cost).

```

```