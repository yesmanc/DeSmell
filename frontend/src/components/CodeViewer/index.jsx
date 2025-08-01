import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import styles from './style.module.css'

export default function CodeViewer({ content, path, line, column, onClose }) {
  const editorRef = useRef(null)
  const monacoRef = useRef(null)

  function handleEditorDidMount(editor, monaco) {
    editorRef.current = editor
    monacoRef.current = monaco
    if (line && editorRef.current) {
      // Wait a bit for the editor to fully render
      setTimeout(() => {
        const lineNumber = parseInt(line)
        const columnNumber = parseInt(column) || 1
        
        // Set cursor position
        editorRef.current.setPosition({ 
          lineNumber: lineNumber, 
          column: columnNumber 
        })
        
        // Reveal the line in the center of the editor
        editorRef.current.revealLineInCenter(lineNumber, monaco.editor.ScrollType.Smooth)
        
        // Add line highlighting decoration
        const decorations = editorRef.current.deltaDecorations([], [
          {
            range: new monaco.Range(lineNumber, 1, lineNumber, 1),
            options: {
              isWholeLine: true,
              className: 'highlighted-line',
              glyphMarginClassName: 'highlighted-line-glyph',
              marginClassName: 'highlighted-line-margin'
            }
          }
        ])
        
        // Also add a selection highlight for the specific column position
        if (columnNumber > 1) {
          editorRef.current.deltaDecorations([], [
            {
              range: new monaco.Range(lineNumber, columnNumber, lineNumber, columnNumber + 1),
              options: {
                className: 'highlighted-column',
                inlineClassName: 'highlighted-column-inline'
              }
            }
          ])
        }
        
        // Focus the editor
        editorRef.current.focus()
        
        // Store decorations for cleanup
        editorRef.current._highlightDecorations = decorations
      }, 100)
    }
  }

  // Handle cursor positioning when line/column changes
  useEffect(() => {
    if (editorRef.current && monacoRef.current && line) {
      const lineNumber = parseInt(line)
      const columnNumber = parseInt(column) || 1
      
      // Clear previous decorations
      if (editorRef.current._highlightDecorations) {
        editorRef.current.deltaDecorations(editorRef.current._highlightDecorations, [])
      }
      
      // Set new position and decorations
      setTimeout(() => {
        editorRef.current.setPosition({ 
          lineNumber: lineNumber, 
          column: columnNumber 
        })
        
        editorRef.current.revealLineInCenter(lineNumber)
        
        // Add new decorations
        const decorations = editorRef.current.deltaDecorations([], [
          {
            range: new monacoRef.current.Range(lineNumber, 1, lineNumber, 1),
            options: {
              isWholeLine: true,
              className: 'highlighted-line',
              glyphMarginClassName: 'highlighted-line-glyph',
              marginClassName: 'highlighted-line-margin'
            }
          }
        ])
        
        if (columnNumber > 1) {
          editorRef.current.deltaDecorations([], [
            {
              range: new monacoRef.current.Range(lineNumber, columnNumber, lineNumber, columnNumber + 1),
              options: {
                className: 'highlighted-column',
                inlineClassName: 'highlighted-column-inline'
              }
            }
          ])
        }
        
        editorRef.current._highlightDecorations = decorations
      }, 100)
    }
  }, [line, column])

  // Handle clicks outside the modal to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (event.target.className === styles.modalOverlay) {
        onClose()
      }
    }

    const handleEscapeKey = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscapeKey)
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [onClose])

  // Determine language from file extension
  const getLanguage = (filePath) => {
    if (!filePath) return 'text'
    
    const extension = filePath.split('.').pop()?.toLowerCase()
    
    const languageMap = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'cs': 'csharp',
      'php': 'php',
      'rb': 'ruby',
      'go': 'go',
      'rs': 'rust',
      'swift': 'swift',
      'kt': 'kotlin',
      'scala': 'scala',
      'html': 'html',
      'css': 'css',
      'scss': 'scss',
      'sass': 'sass',
      'less': 'less',
      'json': 'json',
      'xml': 'xml',
      'yaml': 'yaml',
      'yml': 'yaml',
      'md': 'markdown',
      'sql': 'sql',
      'sh': 'shell',
      'bash': 'shell',
      'zsh': 'shell',
      'fish': 'shell',
      'ps1': 'powershell',
      'r': 'r',
      'matlab': 'matlab',
      'm': 'objective-c'
    }
    
    return languageMap[extension] || 'text'
  }

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <div className={styles.header}>
          <div className={styles.fileInfo}>
            <span className={styles.filePath}>{path}</span>
            {line && (
              <span className={styles.lineInfo}>
                Line {line}{column ? `, Column ${column}` : ''}
              </span>
            )}
          </div>
          <button onClick={onClose} className={styles.closeButton} title="Close (Esc)">
            &times;
          </button>
        </div>
        <div className={styles.editorContainer}>
          <Editor
            height="100%"
            language={getLanguage(path)}
            path={path}
            value={content}
            onMount={handleEditorDidMount}
            theme="vs-dark"
            options={{
              readOnly: true,
              minimap: { enabled: true },
              scrollBeyondLastLine: false,
              fontSize: 14,
              lineNumbers: 'on',
              glyphMargin: true,
              folding: true,
              selectOnLineNumbers: true,
              automaticLayout: true,
            }}
          />
        </div>
      </div>
    </div>
  )
}
