import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import styles from './style.module.css'

export default function CodeViewer({ content, path, line, column, onClose }) {
  const editorRef = useRef(null)
  const monacoRef = useRef(null)
  const [isContentReady, setIsContentReady] = useState(false)

  function handleEditorDidMount(editor, monaco) {
    editorRef.current = editor
    monacoRef.current = monaco
    
    // Mark content as ready after editor is mounted
    setIsContentReady(true)
  }

  // Apply highlighting when content is ready and line is specified
  useEffect(() => {
    if (!isContentReady || !editorRef.current || !monacoRef.current || !line || !content) {
      return
    }

    const applyHighlighting = () => {
      if (!editorRef.current || !monacoRef.current) return
      
      // Verify that the editor has the model loaded with content
      const model = editorRef.current.getModel()
      if (!model || model.getLineCount() === 0) {
        // Model not ready yet, try again shortly
        return false
      }
      
      const lineNumber = parseInt(line)
      const columnNumber = parseInt(column) || 1
      
      // Verify line number is valid
      if (lineNumber > model.getLineCount()) {
        console.warn(`Line ${lineNumber} exceeds file length (${model.getLineCount()} lines)`)
        return true // Stop retrying
      }
      
      // Clear previous decorations
      if (editorRef.current._highlightDecorations) {
        editorRef.current.deltaDecorations(editorRef.current._highlightDecorations, [])
      }
      
      // Set cursor position
      editorRef.current.setPosition({ 
        lineNumber: lineNumber, 
        column: columnNumber 
      })
      
      // Reveal the line in the center of the editor
      editorRef.current.revealLineInCenter(lineNumber, monacoRef.current.editor.ScrollType.Smooth)
      
      // Add line highlighting decoration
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
      
      // Also add a selection highlight for the specific column position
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
      
      // Focus the editor
      editorRef.current.focus()
      
      // Store decorations for cleanup
      editorRef.current._highlightDecorations = decorations
      
      return true // Successfully applied
    }

    // Retry logic with exponential backoff
    let retryCount = 0
    const maxRetries = 10
    const baseDelay = 100
    
    const tryApplyHighlighting = () => {
      const success = applyHighlighting()
      
      if (!success && retryCount < maxRetries) {
        retryCount++
        const delay = baseDelay * Math.pow(1.5, retryCount) // Exponential backoff
        timeoutId = setTimeout(tryApplyHighlighting, delay)
      }
    }
    
    let timeoutId = setTimeout(tryApplyHighlighting, 100)
    
    return () => clearTimeout(timeoutId)
  }, [isContentReady, content, line, column])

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
