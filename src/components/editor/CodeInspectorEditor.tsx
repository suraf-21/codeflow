import { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';

let monacoConfigured = false;

function ensureMonacoWorkers() {
  if (monacoConfigured || typeof window === 'undefined') return;
  monacoConfigured = true;

  (self as unknown as {
    MonacoEnvironment?: {
      getWorker: (_moduleId: string, label: string) => Worker;
    };
  }).MonacoEnvironment = {
    getWorker(_moduleId: string, label: string) {
      if (label === 'typescript' || label === 'javascript') {
        return new tsWorker();
      }
      if (label === 'json') {
        return new jsonWorker();
      }
      return new editorWorker();
    },
  };
}

function languageFromExtension(ext: string): string {
  switch (ext) {
    case '.ts':
    case '.tsx':
      return 'typescript';
    case '.js':
    case '.jsx':
    case '.mjs':
    case '.cjs':
      return 'javascript';
    case '.json':
      return 'json';
    default:
      return 'plaintext';
  }
}

interface CodeInspectorEditorProps {
  value: string;
  extension: string;
  targetLine?: number | null;
  height?: string;
}

export function CodeInspectorEditor({
  value,
  extension,
  targetLine,
  height = '340px',
}: CodeInspectorEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    ensureMonacoWorkers();
    if (!containerRef.current) return;

    const instance = monaco.editor.create(containerRef.current, {
      value,
      language: languageFromExtension(extension),
      theme: 'vs-dark',
      readOnly: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 12.5,
      fontFamily: 'JetBrains Mono, Fira Code, ui-monospace, monospace',
      lineNumbers: 'on',
      renderLineHighlight: 'line',
      automaticLayout: true,
      padding: { top: 8, bottom: 8 },
    });

    editorRef.current = instance;

    return () => {
      instance.dispose();
      editorRef.current = null;
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (model) {
      monaco.editor.setModelLanguage(model, languageFromExtension(extension));
      if (model.getValue() !== value) {
        model.setValue(value);
      }
    }
  }, [value, extension]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !targetLine || targetLine < 1) return;
    editor.revealLineInCenter(targetLine);
    editor.setPosition({ lineNumber: targetLine, column: 1 });
    const decorations = editor.createDecorationsCollection([
      {
        range: new monaco.Range(targetLine, 1, targetLine, 1),
        options: {
          isWholeLine: true,
          className: 'bg-accent/15',
        },
      },
    ]);

    const timer = window.setTimeout(() => {
      decorations.clear();
    }, 2400);

    return () => {
      window.clearTimeout(timer);
      decorations.clear();
    };
  }, [targetLine, value]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full overflow-hidden rounded border border-line bg-[#0B0F14]"
    />
  );
}