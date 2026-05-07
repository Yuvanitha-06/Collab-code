// client/src/Editor.jsx — Monaco Editor with Socket.io sync
import React, { useEffect, useRef } from 'react';
import MonacoEditor from '@monaco-editor/react';

export default function Editor({ socket, code, setCode }) {
  const editorRef = useRef(null);
  const isRemoteChange = useRef(false);

  useEffect(() => {
    if (!socket) return;

    socket.on('code-update', ({ changes, versionId }) => {
      if (!editorRef.current) return;
      isRemoteChange.current = true;
      const model = editorRef.current.getModel();
      model.pushEditOperations([], changes.map(c => ({
        range: c.range,
        text: c.text,
      })), () => null);
      isRemoteChange.current = false;
    });

    socket.on('resync-required', () => {
      // Ask server for full snapshot
      socket.emit('request-full-sync');
    });

    return () => { socket.off('code-update'); socket.off('resync-required'); };
  }, [socket]);

  function handleEditorMount(editor) {
    editorRef.current = editor;
    editor.onDidChangeCursorPosition(({ position }) => {
      socket?.emit('cursor-move', position);
    });
  }

  function handleChange(value, event) {
    if (isRemoteChange.current) return;
    setCode(value);
    socket?.emit('code-change', {
      changes: event.changes,
      versionId: editorRef.current?.getModel()?.getVersionId(),
      fullCode: value,
    });
  }

  return (
    <MonacoEditor
      height="100%"
      defaultLanguage="javascript"
      theme="vs-dark"
      value={code}
      onChange={handleChange}
      onMount={handleEditorMount}
      options={{
        fontSize: 13,
        fontFamily: 'JetBrains Mono, monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        lineNumbers: 'on',
        renderLineHighlight: 'all',
        cursorBlinking: 'smooth',
        smoothScrolling: true,
      }}
    />
  );
}
