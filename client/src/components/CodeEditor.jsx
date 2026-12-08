import { useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { Moon, Play, RotateCcw, Send, Sparkles, Sun } from 'lucide-react';

if (typeof window !== 'undefined' && !window.__codyzaMonacoInit) {
  window.__codyzaMonacoInit = true;
  self.MonacoEnvironment = {
    getWorker(_workerId, label) {
      if (label === 'typescript' || label === 'javascript') {
        return new tsWorker();
      }
      return new editorWorker();
    },
  };
  loader.config({ monaco });
}

export default function CodeEditor({
  language,
  onLanguageChange,
  code,
  onChange,
  onReset,
  onRunTests,
  onSubmit,
  isRunning,
  isSubmitting,
  disabled,
  fontSize,
  onFontSizeChange,
}) {
  const editorRef = useRef(null);
  const [editorTheme, setEditorTheme] = useState('ivory-horizon');

  const handleBeforeMount = (monacoInstance) => {
    monacoInstance.editor.defineTheme('ivory-horizon', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '556D82', fontStyle: 'italic' },
        { token: 'keyword', foreground: '245B85', fontStyle: 'bold' },
        { token: 'string', foreground: '105E43' },
        { token: 'number', foreground: 'A64321' },
        { token: 'identifier', foreground: '132334' },
        { token: 'type', foreground: '3B739E' },
      ],
      colors: {
        'editor.background': '#FCFBF7',
        'editor.foreground': '#132334',
        'editor.lineHighlightBackground': '#EAF2F8',
        'editorLineNumber.foreground': '#7A8E9F',
        'editorLineNumber.activeForeground': '#245B85',
        'editor.selectionBackground': '#A6C8E266',
        'editorCursor.foreground': '#245B85',
      },
    });
  };

  const handleMount = (editor) => {
    editorRef.current = editor;
  };

  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="editor-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select
            className="select"
            style={{ width: 'auto', padding: '5px 10px', fontSize: '0.84rem' }}
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            aria-label="Programming language"
          >
            <option value="javascript">JavaScript (Node.js)</option>
            <option value="python">Python 3</option>
          </select>

          <select
            className="select"
            style={{ width: 'auto', padding: '5px 8px', fontSize: '0.8rem' }}
            value={fontSize}
            onChange={(e) => onFontSizeChange(Number(e.target.value))}
            aria-label="Editor font size"
          >
            <option value={13}>13px</option>
            <option value={14}>14px</option>
            <option value={16}>16px</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              setEditorTheme((prev) => (prev === 'ivory-horizon' ? 'vs-dark' : 'ivory-horizon'))
            }
            title="Toggle editor light/dark contrast"
          >
            {editorTheme === 'ivory-horizon' ? <Moon size={14} /> : <Sun size={14} />}
            {editorTheme === 'ivory-horizon' ? 'Dark' : 'Light'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleFormat}
            title="Format code"
          >
            <Sparkles size={14} />
            Format
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onReset}
            title="Reset to starter code"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>

      <div className="editor-monaco-wrap">
        <Editor
          height="100%"
          language={language}
          value={code}
          theme={editorTheme}
          beforeMount={handleBeforeMount}
          onMount={handleMount}
          onChange={(val) => onChange(val ?? '')}
          options={{
            fontSize,
            fontFamily: "'JetBrainsMono', 'JetBrains Mono', monospace",
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: language === 'python' ? 4 : 2,
            insertSpaces: true,
            lineNumbers: 'on',
            renderWhitespace: 'selection',
            wordWrap: 'on',
            padding: { top: 12 },
          }}
        />
      </div>

      <div className="editor-actions-bar">
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          Isolated sandbox: {language === 'python' ? 'Python 3' : 'Node 22'}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRunTests}
            disabled={disabled || isRunning || isSubmitting}
          >
            <Play size={14} />
            {isRunning ? 'Running...' : 'Run Sample Tests'}
          </button>
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={onSubmit}
            disabled={disabled || isRunning || isSubmitting}
          >
            <Send size={14} />
            {isSubmitting ? 'Evaluating...' : 'Submit Solution'}
          </button>
        </div>
      </div>
    </div>
  );
}
