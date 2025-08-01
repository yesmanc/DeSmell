import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import styles from './style.module.css'
import CodeViewer from '../CodeViewer'

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function OccurrencesList({ type, identifier, title }) {
  const [occurrences, setOccurrences] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const { projectId } = useParams()

  const handleOccurrenceClick = async (occurrence) => {
    if (!occurrence.path) {
      console.error("No path for this occurrence.")
      return
    }
    
    setIsLoadingFile(true)
    setSelectedFile(occurrence)

    try {
      const token = localStorage.getItem('token')
      const url = `${VITE_API_URL}/project/${projectId}/file?path=${encodeURIComponent(occurrence.path)}`
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`)
      }

      const content = await response.text()
      setFileContent(content)
    } catch (err) {
      console.error(err)
      setError(err.message)
    } finally {
      setIsLoadingFile(false)
    }
  }

  const handleCloseViewer = () => {
    setSelectedFile(null)
    setFileContent('')
  }

  useEffect(() => {
    if (!identifier || !projectId) return

    const fetchOccurrences = async () => {
      try {
        setLoading(true)
        const token = localStorage.getItem('token')
        
        let url
        if (type === 'codeSmells') {
          url = `${VITE_API_URL}/metric/get-ocurrences-by-code-smell/${projectId}/${encodeURIComponent(identifier)}`
        } else if (type === 'modules') {
          url = `${VITE_API_URL}/metric/get-ocurrences-by-module/${projectId}/${encodeURIComponent(identifier)}`
        }

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        })

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`)
        }

        const data = await response.json()
        setOccurrences(data.ocurrences || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchOccurrences()
  }, [identifier, projectId, type])

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading occurrences...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <p>Error loading occurrences: {error}</p>
      </div>
    )
  }

  if (occurrences.length === 0) {
    return (
      <div className={styles.emptyContainer}>
        <p>No occurrences found for {title}</p>
      </div>
    )
  }

  return (
    <>
      <div className={styles.occurrencesList}>
        <div className={styles.header}>
          <h3>All occurrences of "{title}"</h3>
          <div className={styles.count}>{occurrences.length} occurrences found</div>
        </div>
        
        <div className={styles.occurrencesContainer}>
          {occurrences.map((occurrence, index) => (
            <div 
              key={index} 
              className={`${styles.occurrenceItem} ${styles.clickable}`} 
              onClick={() => handleOccurrenceClick(occurrence)}
              title="Click to view file content"
            >
              <div className={styles.occurrenceHeader}>
                {type === 'codeSmells' && (
                  <div className={styles.fileName}>
                    {occurrence.path ? occurrence.path.split('/').pop() : 'Unknown file'}
                  </div>
                )}
                <div className={styles.location}>
                  Line {occurrence.line != null ? occurrence.line : 'N/A'}, Column {occurrence.column != null ? occurrence.column : 'N/A'}
                </div>
              </div>
              
              <div className={styles.filePath}>
                <span className={styles.pathLabel}>Path:</span> {occurrence.path || 'Unknown path'}
              </div>
              
              {type === 'modules' && occurrence.symbol && (
                <div className={styles.symbol}>
                  <span className={styles.symbolLabel}>Symbol:</span> 
                  <span className={styles.symbolBadge}>
                    {occurrence.symbol}
                  </span>
                </div>
              )}
              
              {occurrence.type && (
                <div className={styles.issueType}>
                  <span className={styles.typeLabel}>Type:</span> 
                  <span className={`${styles.typeBadge} ${occurrence.type.toLowerCase()}`}>
                    {occurrence.type}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      
      {(selectedFile || isLoadingFile) && (
        <CodeViewer
          path={selectedFile?.path}
          line={selectedFile?.line}
          column={selectedFile?.column}
          content={isLoadingFile ? 'Loading file...' : fileContent}
          onClose={handleCloseViewer}
        />
      )}
    </>
  )
}
