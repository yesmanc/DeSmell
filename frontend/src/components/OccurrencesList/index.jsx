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

  const codeSmellExternalLink = {
    'too-complex': 'https://gitlab.com/interscity/dsmlcodingpatterns/-/blob/main/high-cyclomatic-complexity.md',
    'too-many-arguments': 'https://gitlab.com/interscity/dsmlcodingpatterns/-/blob/main/too-many-arguments.md',
    'too-many-locals': 'https://gitlab.com/interscity/dsmlcodingpatterns/-/blob/main/too-many-local-variables.md',
    'too-many-instance-attributes': 'https://gitlab.com/interscity/dsmlcodingpatterns/-/blob/main/too-many-instances-attributes.md',
    'too-many-statements': 'https://gitlab.com/interscity/dsmlcodingpatterns/-/blob/main/too-many-statements.md'
  }

  return (
    <>
      <div className={styles.occurrencesList}>
        <div className={styles.header}>
          {type === 'codeSmells' ? (
            <a
              className={styles.externalLinkButton}
              target="_blank"
              rel="noopener noreferrer"
              href={codeSmellExternalLink[occurrences[0].symbol]}
            >
              Access Antipattern Description
              <svg
                className={styles.externalLinkIcon}
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H18m0 0v4.5M18 6l-7.5 7.5M8.25 7.5H6A2.25 2.25 0 003.75 9.75v8.25A2.25 2.25 0 006 20.25h8.25A2.25 2.25 0 0016.5 18v-2.25" />
              </svg>
            </a>
          ) : (
            <h2></h2>
          )}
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
