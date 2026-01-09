This is the **Ultimate End-to-End Product Requirements Document (PRD)**. It merges the collaborative power of **Miro**, the sketching freedom of **Excalidraw**, and the execution logic of **Python Tutor** into a single, unified system.

---

# 🚀 Project: AlgoCanvas (The "Living" Whiteboard)

**Product Type:** Collaborative Visual Development Environment (CVDE)
**Core Value Prop:** "Draw your logic, and watch it turn into code. Write your code, and watch it turn into a diagram."

---

## 1. System Architecture (The "Winning" Stack)

*This stack is chosen for maximum performance (60FPS) and low latency.*

| Component | Technology | Reasoning |
| --- | --- | --- |
| **Frontend Framework** | **Next.js 14+ (App Router)** | Server-side rendering for auth/dashboard, Client-side for the board. |
| **Language** | **TypeScript (Strict)** | Essential for maintaining complex AST (Abstract Syntax Tree) typings. |
| **Canvas Engine** | **Konva.js / React-Konva** | **Critical Choice.** Uses HTML5 Canvas (GPU accelerated) instead of DOM elements. Handles 50,000+ shapes without lag. |
| **State Management** | **Zustand** | Transient state updates (high-frequency dragging) without triggering React re-renders. |
| **Multiplayer Sync** | **Yjs + WebSocket (Hocuspocus)** | Industry standard for CRDTs. Merges conflicting edits automatically. |
| **Code Execution** | **Pyodide (WASM)** | Runs a full Python kernel inside the user's browser. Zero server latency, high security. |
| **Code Editor** | **Monaco Editor** | The exact engine used in VS Code. Provides Intellisense and syntax highlighting. |

---

## 2. The "Infinite" Whiteboard Layer

*The foundation must feel as good as Miro. If drawing feels bad, users won't stay for the coding features.*

### 2.1 The Rendering Engine

* **Spatial Indexing (Quadtree):** The system must divide the infinite world into "sectors." Only sectors currently visible in the viewport are rendered.
* **Adaptive Resolution:**
* **High Zoom:** Render sharp vector text and smooth curves.
* **Low Zoom (Bird's Eye):** Switch to simplified "LOD" (Level of Detail) blocks—replace text with grey bars to save resources.


* **Input Smoothing:** Use **Catmull-Rom splines** to smooth out freehand drawing so it doesn't look pixelated or jagged.

### 2.2 The "Smart" Interaction Layer

* **Rubber-Banding Connections:**
* Arrows are not static lines. They are "Constraints."
* **Algorithm:** Use an Orthogonal Routing algorithm (A*) that automatically bends lines around obstacles so they don't cross over other nodes.


* **Grid Snapping:** All "CS Blocks" (Arrays, Nodes) snap to a 20px grid to keep diagrams tidy. Freehand drawings ignore the grid.

---

## 3. The "CS Intelligence" Layer (The Innovation)

*This is the "Brain" that differentiates you from every other whiteboard.*

### 3.1 The Bi-Directional Translator

The system maintains a single **Abstract Syntax Tree (AST)** as the source of truth.

* **Flow 1: The "Sketch-to-Code" Pipeline**
1. **User Action:** User drags a "Loop Container" and places a "Print Node" inside it.
2. **Event Listener:** The Board Store detects a parent-child collision.
3. **AST Update:** The JSON tree updates: `parent: Loop_1, children: [Print_1]`.
4. **Transpiler:** A dedicated hook converts the JSON tree into a Python string:
```python
for i in range(10):
    print(variable)

```


5. **UI Update:** The code appears instantly in the side panel.


* **Flow 2: The "Code-to-Sketch" Pipeline**
1. **User Action:** User types `my_list = [1, 2, 3]` in the editor.
2. **Parser:** The system parses this line using `acorn` or a Python parser.
3. **Heuristic Layout:** The system identifies this is a "List." It calculates a free space on the canvas near the user's view.
4. **Renderer:** It spawns a "List Component" with three connected cells containing 1, 2, and 3.



### 3.2 specialized CS Components

These are not just shapes; they are logic containers.

* **The "Scope Box" (Functions/Loops):**
* A semi-transparent rectangular container.
* **Behavior:** If you drag a variable *out* of this box, the connection turns Red (Scope Violation).


* **The "Class Blueprint":**
* A UML-style box.
* **Behavior:** Has a "+" button that spawns "Instance" objects. If you change a method name in the Blueprint, it updates on all Instance objects.


* **The "Memory Stick" (Pointers):**
* A specialized arrow.
* **Behavior:** Can only connect a "Reference" field to a "Object" node. Cannot connect to a "Primitive" (like the number 5).



---

## 4. The "Runtime" Visualizer (The Playback)

*The user presses "RUN". What happens?*

1. **Compilation:** The current board state is serialized into a Python script.
2. **Instrumentation:** The system injects "trace" lines into the code.
* *Original:* `x = x + 1`
* *Injected:* `x = x + 1; send_state_update('line_4', locals())`


3. **Execution:** The code runs in Pyodide.
4. **Playback Loop:** The system receives a JSON array of "Frames."
* **Frame 1:** "Highlight Node A (Yellow)."
* **Frame 2:** "Change value inside Node A from 0 to 1."
* **Frame 3:** "Move Arrow Pointer from Node A to Node B."


5. **The "Scrubber":** A timeline bar appears at the bottom. User can drag the slider back and forth to rewind time and see how the data structure mutated.

---

## 5. UI/UX Specifications

### 5.1 The Layout

* **Left Dock (The Toolkit):**
* **Standard:** Select, Pan, Pen, Text, Eraser.
* **CS Primitives:** Variable, Array, Linked Node, Binary Tree Node, Dictionary.
* **Logic:** Loop Block, If/Else Diamond, Function Container.


* **Right Drawer (The Console):**
* **Top Half:** Monaco Code Editor.
* **Bottom Half:** Terminal / Output.
* **Visualizer Tab:** Stack vs. Heap memory view.


* **Top Bar:**
* Project Name.
* "Compile & Run" (Green Play Button).
* Collaborators (Avatars).



---

## 6. Implementation Roadmap

### Phase 1: The "Paper" (Weeks 1-3)

* **Goal:** A buttery smooth infinite canvas using Next.js and Konva.
* **Deliverable:** You can draw rectangles, zoom in/out, and pan infinitely without lag.
* **Key Tech:** React-Konva, Zustand.

### Phase 2: The "Bridge" (Weeks 4-6)

* **Goal:** Connect a shape to the Code Editor.
* **Deliverable:** Create a "Variable Node." When you change its value on the board, it updates a variable in the Monaco editor.
* **Key Tech:** Monaco Editor, Custom Parser.

### Phase 3: The "Engine" (Weeks 7-10)

* **Goal:** Run the code and animate.
* **Deliverable:** Integrate Pyodide. Implement the "Play" button that runs a simple script and highlights shapes.
* **Key Tech:** Pyodide, Web Workers.

### Phase 4: The "Classroom" (Weeks 11+)

* **Goal:** Multiplayer.
* **Deliverable:** Integrate Yjs. Allow two browsers to move the same shape instantly.
* **Key Tech:** Yjs, Hocuspocus server.

---

### 🛑 Critical "Gotchas" to Avoid

1. **Do not build a Parser from scratch:** Use existing libraries (like `acorn` for JS or `ast` module in Python) to generate the AST.
2. **Do not use SVG for the main board:** SVGs kill browser performance after 1,000 nodes. You **must** use Canvas (Konva).
3. **Do not sync every pixel of mouse movement:** Throttle cursor updates to 50ms, otherwise, you will crash your WebSocket server.