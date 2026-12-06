import { useRef, useState } from 'react';
import type { Project } from '../types/project';
import type { RawImportedFile } from '../types/file';
import type { CompilerPathConfig } from '../types/analysis';
import {
  extractCompilerPathConfig,
  importFromZipFile,
  openFolderWithPicker,
  supportsDirectoryPicker,
} from '../services/fileImportService';
import {
  listStoredProjects,
  loadGraphLayout,
  loadProjectFromStorage,
  saveProjectToStorage,
} from '../services/storageService';
import { runProjectAnalysisInWorker } from '../analysis/worker/analysisClient';
import { useProjectStore } from '../store/projectStore';
import { useGraphStore } from '../store/graphStore';
import { useUiStore } from '../store/uiStore';
import { useWorkspaceSync } from '../hooks/useWorkspaceSync';
import { AppProviders } from './providers/AppProviders';
import { TopNav } from '../components/layout/TopNav';
import { LeftSidebar } from '../components/layout/LeftSidebar';
import { RightInspector } from '../components/layout/RightInspector';
import { StatusBar } from '../components/layout/StatusBar';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { WelcomeScreen } from '../features/project-import/WelcomeScreen';
import { ImportProgressModal } from '../features/project-import/ImportProgressModal';
import { ImportSettingsModal } from '../features/project-import/ImportSettingsModal';
import { OverviewView } from '../features/dashboard/OverviewView';
import { ExplorerView } from '../features/project-explorer/ExplorerView';
import { ArchitectureView } from '../features/architecture/ArchitectureView';
import { FunctionsView } from '../features/function-explorer/FunctionsView';
import { InsightsView } from '../features/insights/InsightsView';
import { SAMPLE_PROJECT_FILES } from '../../tests/fixtures/sampleProjectFixture';

export function App() {
  useWorkspaceSync();

  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const currentProject = useProjectStore((s) => s.currentProject);
  const recentProjects = useProjectStore((s) => s.recentProjects);
  const progress = useProjectStore((s) => s.progress);
  const importWarnings = useProjectStore((s) => s.importWarnings);
  const persistSourceByDefault = useProjectStore((s) => s.persistSourceByDefault);
  const hotspotThreshold = useProjectStore((s) => s.hotspotThreshold);

  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const setRecentProjects = useProjectStore((s) => s.setRecentProjects);
  const setProgress = useProjectStore((s) => s.setProgress);
  const setImportWarnings = useProjectStore((s) => s.setImportWarnings);

  const activeTab = useUiStore((s) => s.activeTab);
  const isSettingsOpen = useUiStore((s) => s.isSettingsOpen);
  const mobilePanel = useUiStore((s) => s.mobilePanel);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);
  const selectFile = useUiStore((s) => s.selectFile);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const setMobilePanel = useUiStore((s) => s.setMobilePanel);

  const setSelectedNodeId = useGraphStore((s) => s.setSelectedNodeId);
  const setSelectedFunctionId = useGraphStore((s) => s.setSelectedFunctionId);
  const setCustomPositions = useGraphStore((s) => s.setCustomPositions);

  const canPickFolder = supportsDirectoryPicker();

  async function runAnalysisPipeline(params: {
    name: string;
    rootPath: string;
    sourceKind: Project['sourceKind'];
    rawFiles: RawImportedFile[];
    pathConfig?: CompilerPathConfig;
    warnings?: string[];
  }) {
    setImportError(null);
    setImportWarnings(params.warnings ?? []);
    const projectId = `proj:${params.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}:${Date.now()}`;

    try {
      setProgress({
        stage: 'parsing',
        current: 0,
        total: params.rawFiles.length,
        message: 'Starting static analysis worker...',
      });

      const result = await runProjectAnalysisInWorker(
        {
          projectId,
          projectName: params.name,
          rootPath: params.rootPath,
          rawFiles: params.rawFiles,
          pathConfig: params.pathConfig,
          hotspotThreshold,
        },
        (evt) => setProgress(evt)
      );

      const hasErrors = result.files.some((f) => f.analysisStatus === 'error');
      const project: Project = {
        id: projectId,
        name: params.name,
        rootPath: params.rootPath,
        sourceKind: params.sourceKind,
        files: result.files,
        dependencies: result.dependencies,
        functions: result.functions,
        dependencyGraph: result.dependencyGraph,
        callGraph: result.callGraph,
        insights: result.insights,
        importedAt: new Date().toISOString(),
        lastAnalyzedAt: result.analyzedAt,
        analysisStatus: hasErrors ? 'partial-error' : 'completed',
        errorMessage: null,
        persistContent: persistSourceByDefault,
      };

      setCurrentProject(project);
      setCustomPositions({});
      setSelectedFunctionId(null);

      const initialFile =
        project.files.find((f) => f.analysisStatus !== 'skipped') ?? project.files[0];
      if (initialFile) {
        selectFile(initialFile.id, null);
        setSelectedNodeId(initialFile.id);
      } else {
        selectFile(null, null);
        setSelectedNodeId(null);
      }

      setActiveTab('architecture');
      await saveProjectToStorage(project);
      const updatedRecent = await listStoredProjects();
      setRecentProjects(updatedRecent);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while analyzing the project.';
      setImportError(msg);
    } finally {
      setProgress(null);
    }
  }

  const handleOpenFolder = async () => {
    setImportError(null);
    try {
      setProgress({
        stage: 'reading',
        current: 0,
        total: 1,
        message: 'Waiting for folder selection...',
      });
      const bundle = await openFolderWithPicker((count, currentPath) => {
        setProgress({
          stage: 'reading',
          current: count,
          total: count + 1,
          currentFile: currentPath,
          message: `Reading ${currentPath}`,
        });
      });

      if (!bundle) {
        setProgress(null);
        return;
      }

      await runAnalysisPipeline({
        name: bundle.name,
        rootPath: bundle.rootPath,
        sourceKind: 'folder',
        rawFiles: bundle.rawFiles,
        pathConfig: bundle.pathConfig,
        warnings: bundle.warnings,
      });
    } catch (err) {
      setProgress(null);
      setImportError(
        err instanceof Error ? err.message : 'Unable to read selected folder.'
      );
    }
  };

  const handleZipInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    try {
      setProgress({
        stage: 'reading',
        current: 0,
        total: 1,
        message: `Extracting ${file.name}...`,
      });
      const bundle = await importFromZipFile(file, (count, currentPath) => {
        setProgress({
          stage: 'reading',
          current: count,
          total: count + 1,
          currentFile: currentPath,
          message: `Reading ${currentPath}`,
        });
      });

      await runAnalysisPipeline({
        name: bundle.name,
        rootPath: bundle.rootPath,
        sourceKind: 'zip',
        rawFiles: bundle.rawFiles,
        pathConfig: bundle.pathConfig,
        warnings: bundle.warnings,
      });
    } catch (err) {
      setProgress(null);
      setImportError(
        err instanceof Error ? err.message : 'Unable to import ZIP archive.'
      );
    }
  };

  const handleLoadSampleProject = async () => {
    await runAnalysisPipeline({
      name: 'sample-project',
      rootPath: 'sample-project',
      sourceKind: 'sample',
      rawFiles: SAMPLE_PROJECT_FILES,
      pathConfig: extractCompilerPathConfig(SAMPLE_PROJECT_FILES),
    });
  };

  const handleOpenStoredProject = async (projectId: string) => {
    const stored = await loadProjectFromStorage(projectId);
    if (!stored) {
      setImportError('Stored workspace could not be loaded from IndexedDB.');
      return;
    }
    setImportError(null);
    setCurrentProject(stored);
    const savedLayout = await loadGraphLayout(stored.id);
    setCustomPositions(savedLayout ?? {});
    const firstFile =
      stored.files.find((f) => f.analysisStatus !== 'skipped') ?? stored.files[0];
    selectFile(firstFile?.id ?? null, null);
    setSelectedNodeId(firstFile?.id ?? null);
    setActiveTab('architecture');
  };

  return (
    <AppProviders>
      <div className="flex h-full flex-col bg-canvas text-ink overflow-hidden">
        <input
          ref={zipInputRef}
          type="file"
          accept=".zip,application/zip"
          onChange={(e) => void handleZipInputChange(e)}
          className="hidden"
        />

        <TopNav
          projectName={currentProject?.name ?? null}
          onOpenFolder={() => void handleOpenFolder()}
          onOpenZipClick={() => zipInputRef.current?.click()}
          canPickFolder={canPickFolder}
        />

        {importError && currentProject && (
          <ErrorBanner
            title="Import Warning"
            message={importError}
            onDismiss={() => setImportError(null)}
          />
        )}

        {importWarnings.length > 0 && currentProject && (
          <ErrorBanner
            title="Skipped Files"
            message={`${importWarnings.length} file(s) were skipped during import (e.g. binary or oversized files).`}
            onDismiss={() => setImportWarnings([])}
          />
        )}

        {!currentProject ? (
          <WelcomeScreen
            canPickFolder={canPickFolder}
            recentProjects={recentProjects}
            errorMessage={importError}
            onOpenFolder={() => void handleOpenFolder()}
            onOpenZipClick={() => zipInputRef.current?.click()}
            onLoadSampleProject={() => void handleLoadSampleProject()}
            onOpenStoredProject={(id) => void handleOpenStoredProject(id)}
          />
        ) : (
          <>
            {/* Compact screen toggle between central workspace and right inspector */}
            <div className="flex items-center justify-between border-b border-line bg-panel px-3 py-1.5 text-xs lg:hidden">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setMobilePanel('workspace')}
                  className={`rounded px-2.5 py-1 ${
                    mobilePanel === 'workspace'
                      ? 'bg-accent text-canvas font-medium'
                      : 'bg-sidebar text-ink'
                  }`}
                >
                  Workspace
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePanel('inspector')}
                  className={`rounded px-2.5 py-1 ${
                    mobilePanel === 'inspector'
                      ? 'bg-accent text-canvas font-medium'
                      : 'bg-sidebar text-ink'
                  }`}
                >
                  Inspector
                </button>
              </div>
              <span className="font-mono text-[11px] text-muted">
                {currentProject.files.length} files
              </span>
            </div>

            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div className="hidden md:flex">
                <LeftSidebar
                  files={currentProject.files}
                  insightCount={currentProject.insights.length}
                />
              </div>

              <main
                className={`min-w-0 flex-1 flex-col overflow-hidden bg-canvas ${
                  mobilePanel === 'inspector' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                {activeTab === 'overview' && <OverviewView project={currentProject} />}
                {activeTab === 'explorer' && (
                  <ExplorerView files={currentProject.files} />
                )}
                {activeTab === 'architecture' && (
                  <ArchitectureView
                    projectId={currentProject.id}
                    graph={currentProject.dependencyGraph}
                  />
                )}
                {activeTab === 'functions' && (
                  <FunctionsView
                    functions={currentProject.functions}
                    callGraph={currentProject.callGraph}
                  />
                )}
                {activeTab === 'insights' && (
                  <InsightsView insights={currentProject.insights} />
                )}
              </main>

              <div
                className={`${
                  mobilePanel === 'inspector' ? 'flex w-full lg:w-auto' : 'hidden lg:flex'
                }`}
              >
                <RightInspector
                  files={currentProject.files}
                  functions={currentProject.functions}
                  dependencyGraph={currentProject.dependencyGraph}
                />
              </div>
            </div>

            <StatusBar
              projectName={currentProject.name}
              fileCount={currentProject.files.length}
              dependencyCount={currentProject.dependencyGraph.edges.length}
              status={currentProject.analysisStatus}
            />
          </>
        )}

        <ImportProgressModal progress={progress} />

        <ImportSettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setSettingsOpen(false)}
          onSelectStoredProject={(id) => void handleOpenStoredProject(id)}
        />
      </div>
    </AppProviders>
  );
}