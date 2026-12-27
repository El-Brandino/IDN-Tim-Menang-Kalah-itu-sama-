import React from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker.js?worker';
import cssWorker from 'monaco-editor/language/css/css.worker.js?worker';
import htmlWorker from 'monaco-editor/language/html/html.worker.js?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';

self.MonacoEnvironment = {
    getWorker(_, label) {
        if (label === 'json') {
            return new jsonWorker();
        }
        if (label === 'css' || label === 'scss' || label === 'less') {
            return new cssWorker();
        }
        if (label === 'html' || label === 'handlebars' || label === 'razor') {
            return new htmlWorker();
        }
        if (label === 'typescript' || label === 'javascript') {
            return new tsWorker();
        }

        return new editorWorker();
    },
};

loader.config({ monaco });

const languageLabels = {
    python: 'Python',
    javascript: 'JavaScript',
    'html-css': 'HTML & CSS',
};

const monacoLanguages = {
    python: 'python',
    javascript: 'javascript',
    'html-css': 'html',
};

export default function CodeEditor({ language, value, onChange }) {
    const label = languageLabels[language] ?? (language ? `${language.charAt(0).toUpperCase()}${language.slice(1)}` : 'Code');

    return (
        <div aria-label={`${label} code editor`} className="code-editor-wrap" role="group">
            <Editor
                height="100%"
                language={monacoLanguages[language] ?? language ?? 'plaintext'}
                loading={<div className="editor-loading" role="status">Loading code editor…</div>}
                onChange={(nextValue) => onChange(nextValue ?? '')}
                options={{
                    automaticLayout: true,
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 14,
                    lineHeight: 24,
                    minimap: { enabled: false },
                    padding: { top: 16, bottom: 16 },
                    renderLineHighlight: 'line',
                    scrollBeyondLastLine: false,
                    tabSize: 4,
                    wordWrap: 'on',
                    theme: 'vs-dark',
                }}
                value={value}
            />
        </div>
    );
}
