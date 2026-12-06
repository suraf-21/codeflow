# CodeFlow

**Understand Your Code Visually.**

CodeFlow is a lightweight, client-side visual code exploration tool for JavaScript and TypeScript repositories. It parses real source files locally in the browser using the TypeScript Compiler API and transforms file imports, function relationships, and basic architectural patterns into interactive diagrams.

## Main Features

- **Project Importer**: Import a local project directory via the File System Access API or upload a `.zip` archive via JSZip. Automatically ignores `node_modules`, `.git`, `dist`, `build`, `coverage`, binary files, and oversized files.
- **Project Explorer**: Navigate the folder tree with extension icons, file search, line counts, and parsed import/export/class/function summaries.
- **Dependency Graph (`@xyflow/react`)**: Interactive file dependency graph with directional arrows, search, file-role filtering, node isolation ("Hide unrelated"), minimap, fit-to-view, persistent node layout, circular edge highlighting, and unresolved import warnings.
- **Function Explorer**: Extracts function declarations, arrow functions, function expressions, class methods, parameters, return types, and statically resolvable call edges.
- **Code Inspector & Architectural Insights**: Read-only Monaco Editor synchronized with graph and function selections, plus static detectors for circular dependencies, potentially unused exports, and dependency hotspots.

## Screenshots

> Add workspace screenshots here (Welcome Screen, Architecture Dependency Graph, Function Explorer, and Code Inspector).

## Technology Stack

- **UI & State**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Zustand
- **Graphs & Editor**: `@xyflow/react` (React Flow), Monaco Editor
- **Static Analysis & Workers**: TypeScript Compiler API (`typescript`), Web Workers, Comlink
- **Import & Persistence**: JSZip, IndexedDB (`idb`)
- **Testing**: Vitest, React Testing Library

## Installation & Execution

```bash
npm install
npm run dev