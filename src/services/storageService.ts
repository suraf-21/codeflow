import { openDB, type DBSchema } from 'idb';
import type { GraphNodePosition } from '../types/graph';
import type { Project, ProjectSummaryMeta } from '../types/project';

const DB_NAME = 'codeflow_local_db';
const DB_VERSION = 1;

interface CodeFlowDBSchema extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { 'by-importedAt': string };
  };
  layouts: {
    key: string;
    value: {
      projectId: string;
      positions: Record<string, GraphNodePosition>;
      updatedAt: string;
    };
  };
  meta: {
    key: string;
    value: {
      key: string;
      lastProjectId: string | null;
      hotspotThreshold: number;
      persistSourceByDefault: boolean;
    };
  };
}

function getDbSafe() {
  if (typeof indexedDB === 'undefined') {
    return null;
  }
  return openDB<CodeFlowDBSchema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        const store = db.createObjectStore('projects', { keyPath: 'id' });
        store.createIndex('by-importedAt', 'importedAt');
      }
      if (!db.objectStoreNames.contains('layouts')) {
        db.createObjectStore('layouts', { keyPath: 'projectId' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    },
  });
}

export async function saveProjectToStorage(project: Project): Promise<void> {
  try {
    const db = await getDbSafe();
    if (!db) return;

    const projectToStore: Project = project.persistContent
      ? project
      : {
          ...project,
          files: project.files.map((f) => ({ ...f, content: '' })),
        };

    await db.put('projects', projectToStore);
    await db.put('meta', {
      key: 'preferences',
      lastProjectId: project.id,
      hotspotThreshold: 4,
      persistSourceByDefault: project.persistContent,
    });
  } catch {
    // Graceful fallback when IndexedDB is unavailable or quota-restricted
  }
}

export async function loadProjectFromStorage(projectId: string): Promise<Project | null> {
  try {
    const db = await getDbSafe();
    if (!db) return null;
    const found = await db.get('projects', projectId);
    return found ?? null;
  } catch {
    return null;
  }
}

export async function listStoredProjects(): Promise<ProjectSummaryMeta[]> {
  try {
    const db = await getDbSafe();
    if (!db) return [];
    const all = await db.getAll('projects');
    return all
      .sort((a, b) => b.importedAt.localeCompare(a.importedAt))
      .map((p) => ({
        id: p.id,
        name: p.name,
        rootPath: p.rootPath,
        sourceKind: p.sourceKind,
        importedAt: p.importedAt,
        lastAnalyzedAt: p.lastAnalyzedAt,
        fileCount: p.files.length,
        folderCount: Math.max(
          1,
          new Set(p.files.map((f) => f.path.split('/').slice(0, -1).join('/')).filter(Boolean)).size
        ),
        dependencyCount: p.dependencyGraph.edges.length,
        functionCount: p.functions.length,
        insightCount: p.insights.length,
        persistContent: p.persistContent,
      }));
  } catch {
    return [];
  }
}

export async function deleteStoredProject(projectId: string): Promise<void> {
  try {
    const db = await getDbSafe();
    if (!db) return;
    await db.delete('projects', projectId);
    await db.delete('layouts', projectId);

    const prefs = await db.get('meta', 'preferences');
    if (prefs && prefs.lastProjectId === projectId) {
      await db.put('meta', {
        ...prefs,
        lastProjectId: null,
      });
    }
  } catch {
    // Ignore storage deletion failure
  }
}

export async function saveGraphLayout(
  projectId: string,
  positions: Record<string, GraphNodePosition>
): Promise<void> {
  try {
    const db = await getDbSafe();
    if (!db) return;
    await db.put('layouts', {
      projectId,
      positions,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Ignore layout persistence failure
  }
}

export async function loadGraphLayout(
  projectId: string
): Promise<Record<string, GraphNodePosition> | null> {
  try {
    const db = await getDbSafe();
    if (!db) return null;
    const record = await db.get('layouts', projectId);
    return record?.positions ?? null;
  } catch {
    return null;
  }
}

export async function loadWorkspacePreferences(): Promise<{
  lastProjectId: string | null;
  hotspotThreshold: number;
  persistSourceByDefault: boolean;
}> {
  try {
    const db = await getDbSafe();
    if (!db) {
      return { lastProjectId: null, hotspotThreshold: 4, persistSourceByDefault: true };
    }
    const prefs = await db.get('meta', 'preferences');
    return {
      lastProjectId: prefs?.lastProjectId ?? null,
      hotspotThreshold: prefs?.hotspotThreshold ?? 4,
      persistSourceByDefault: prefs?.persistSourceByDefault ?? true,
    };
  } catch {
    return { lastProjectId: null, hotspotThreshold: 4, persistSourceByDefault: true };
  }
}

export async function saveWorkspacePreferences(prefs: {
  lastProjectId: string | null;
  hotspotThreshold: number;
  persistSourceByDefault: boolean;
}): Promise<void> {
  try {
    const db = await getDbSafe();
    if (!db) return;
    await db.put('meta', {
      key: 'preferences',
      ...prefs,
    });
  } catch {
    // Ignore preference write failure
  }
}