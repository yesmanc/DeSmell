import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import styles from './style.module.css'

export default function InlineCodeViewer({ content, path, line, highlightStart, highlightEnd }) {
  const editorRef = useRef(null)
  const monacoRef = useRef(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isContentReady, setIsContentReady] = useState(false)

  function handleEditorDidMount(editor, monaco) {
    editorRef.current = editor
    monacoRef.current = monaco
    setIsLoading(false)
    setIsContentReady(true)
  }

  // Apply highlighting when content is ready
  useEffect(() => {
    if (!isContentReady || !editorRef.current || !monacoRef.current || !highlightStart || !highlightEnd || !content) {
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
      
      const startLine = parseInt(highlightStart)
      const endLine = parseInt(highlightEnd)
      
      // Verify line numbers are valid
      if (endLine > model.getLineCount()) {
        console.warn(`End line ${endLine} exceeds file length (${model.getLineCount()} lines)`)
        return true // Stop retrying
      }
      
      // Clear previous decorations
      if (editorRef.current._highlightDecorations) {
        editorRef.current.deltaDecorations(editorRef.current._highlightDecorations, [])
      }
      
      // Set cursor position to the start of highlighted section
      editorRef.current.setPosition({ 
        lineNumber: startLine, 
        column: 1 
      })
      
      // Reveal the highlighted section in the center
      editorRef.current.revealLineInCenter(startLine, monacoRef.current.editor.ScrollType.Smooth)
      
      // Add highlighting decorations for the range
      const decorations = []
      for (let lineNumber = startLine; lineNumber <= endLine; lineNumber++) {
        decorations.push({
          range: new monacoRef.current.Range(lineNumber, 1, lineNumber, 1),
          options: {
            isWholeLine: true,
            className: 'highlighted-line',
            glyphMarginClassName: 'highlighted-line-glyph',
            marginClassName: 'highlighted-line-margin'
          }
        })
      }
      
      const decorationIds = editorRef.current.deltaDecorations([], decorations)
      editorRef.current._highlightDecorations = decorationIds
      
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
  }, [isContentReady, content, highlightStart, highlightEnd])

  const fileName = path ? path.split('/').pop() : 'Unknown file'
  const language = getLanguageFromFilename(fileName)

  function getLanguageFromFilename(filename) {
    const extension = filename.split('.').pop()?.toLowerCase()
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
      'html': 'html',
      'css': 'css',
      'scss': 'scss',
      'json': 'json',
      'xml': 'xml',
      'yaml': 'yaml',
      'yml': 'yaml',
      'md': 'markdown',
      'sql': 'sql',
      'sh': 'shell',
      'bash': 'shell',
      'zsh': 'shell'
    }
    return languageMap[extension] || 'plaintext'
  }

  // Custom CSS for highlighting
  useEffect(() => {
    if (!document.getElementById('inline-codeviewer-styles')) {
      const style = document.createElement('style')
      style.id = 'inline-codeviewer-styles'
      style.textContent = `
        .highlighted-line {
          background-color: rgba(255, 193, 7, 0.2) !important;
          border-left: 3px solid #ffc107 !important;
        }
        .highlighted-line-glyph {
          background-color: #ffc107 !important;
        }
        .highlighted-line-margin {
          background-color: rgba(255, 193, 7, 0.1) !important;
        }
      `
      document.head.appendChild(style)
    }
  }, [])

  if (isLoading && !content) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading file...</p>
      </div>
    )
  }

  return (
    <div className={styles.inlineCodeViewer}>
      <Editor
        height="100%"
        language={language}
        value={content || '// File content not available'}
        onMount={handleEditorDidMount}
        options={{
          readOnly: true,
          theme: 'vs-dark',
          fontSize: 13,
          lineNumbers: 'on',
          glyphMargin: true,
          folding: true,
          lineDecorationsWidth: 10,
          lineNumbersMinChars: 4,
          renderLineHighlight: 'line',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          minimap: { enabled: false },
          wordWrap: 'off',
          scrollbar: {
            vertical: 'auto',
            horizontal: 'auto',
            verticalScrollbarSize: 12,
            horizontalScrollbarSize: 12,
          },
        }}
      />
    </div>
  )
}