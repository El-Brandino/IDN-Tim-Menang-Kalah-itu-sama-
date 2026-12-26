import React from 'react';
import Editor from '@monaco-editor/react';

export default function CodeEditor({ language, value, onChange }) {
    return (
        <div aria-label="Python code editor" className="code-editor-wrap">
            <Editor
                height="360px"
                language={language === 'python' ? 'python' : language}
                onChange={(nextValue) => onChange(nextValue ?? '')}
                options={{
                    automaticLayout: true,
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 13,
                    minimap: { enabled: false },
                    padding: { top: 14, bottom: 14 },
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
