import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import styles from './style.module.css'
import CodeViewer from '../CodeViewer'
import InlineCodeViewer from '../InlineCodeViewer'

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function OccurrencesList({ type, identifier, title, duplicationsData, onBackToList }) {
  const [occurrences, setOccurrences] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const [selectedDuplication, setSelectedDuplication] = useState(null)
  const [firstFileContent, setFirstFileContent] = useState('')
  const [secondFileContent, setSecondFileContent] = useState('')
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

  const handleDuplicationClick = async (duplication) => {
    setIsLoadingFile(true)
    setSelectedDuplication(duplication)

    try {
      const token = localStorage.getItem('token')
      
      // Fetch both files
      const [firstResponse, secondResponse] = await Promise.all([
        fetch(`${VITE_API_URL}/project/${projectId}/file?path=${encodeURIComponent(duplication.firstFile.name)}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${VITE_API_URL}/project/${projectId}/file?path=${encodeURIComponent(duplication.secondFile.name)}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ])

      if (!firstResponse.ok || !secondResponse.ok) {
        throw new Error('Failed to fetch files')
      }

      const [firstContent, secondContent] = await Promise.all([
        firstResponse.text(),
        secondResponse.text()
      ])

      setFirstFileContent(firstContent)
      setSecondFileContent(secondContent)
    } catch (err) {
      console.error('Error fetching duplication files:', err)
      setError(err.message)
    } finally {
      setIsLoadingFile(false)
    }
  }

  const handleCloseViewer = () => {
    setSelectedFile(null)
    setFileContent('')
    setSelectedDuplication(null)
    setFirstFileContent('')
    setSecondFileContent('')
  }

  useEffect(() => {
    if (!identifier || !projectId) return

    const fetchOccurrences = async () => {
      try {
        setLoading(true)
        
        if (type === 'duplications') {
          // For duplications, identifier is now the full duplication object
          if (typeof identifier === 'object' && identifier.firstFile && identifier.secondFile) {
            // Directly show the duplication viewer
            handleDuplicationClick(identifier)
          } else if (duplicationsData && Array.isArray(duplicationsData)) {
            // Fallback: find the specific duplication by identifier string
            const duplication = duplicationsData.find(dup => {
              const dupId = `${dup.firstFile.name}:${dup.firstFile.start}-${dup.firstFile.end}`
              return dupId === identifier
            })
            if (duplication) {
              handleDuplicationClick(duplication)
            }
          }
          setLoading(false)
          return
        }
        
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
  }, [identifier, projectId, type, duplicationsData])

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading{type === 'duplications' ? ' duplication details' : ' occurrences'}...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <p>Error loading {type === 'duplications' ? 'duplication details' : 'occurrences'}: {error}</p>
      </div>
    )
  }

  // For duplications, show the viewer directly
  if (type === 'duplications') {
    if (selectedDuplication || isLoadingFile) {
      return (
        <div className={styles.duplicationViewerContainer}>
          <div className={styles.duplicationViewerHeader}>
            <div className={styles.buttonWrapper}>
              <button 
                className={styles.closeButton} 
                onClick={onBackToList || handleCloseViewer}
                aria-label="Back to duplications list"
                title="Back to duplications list"
              >
                {onBackToList ? '←' : '×'}
              </button>
            </div>
          </div>
          
          <div className={styles.duplicationViewerContent}>
            <div className={styles.fileComparison}>
              <div className={styles.filePanel}>
                <div className={styles.filePanelHeader}>
                  <h4 title={selectedDuplication?.firstFile.name}>{selectedDuplication?.firstFile.name}</h4>
                  <span className={styles.lineRange}>
                    Lines {selectedDuplication?.firstFile.start}-{selectedDuplication?.firstFile.end}
                  </span>
                </div>
                <div className={styles.codeViewerWrapper}>
                  <InlineCodeViewer
                    path={selectedDuplication?.firstFile.name}
                    line={selectedDuplication?.firstFile.start}
                    content={isLoadingFile ? 'Loading first file...' : firstFileContent}
                    highlightStart={selectedDuplication?.firstFile.start}
                    highlightEnd={selectedDuplication?.firstFile.end}
                  />
                </div>
              </div>
              
              <div className={styles.filePanelSeparator}>
                <div className={styles.duplicateIndicator}>
                  <span>DUPLICATE</span>
                  <div className={styles.duplicateArrow}>↔</div>
                </div>
              </div>
              
              <div className={styles.filePanel}>
                <div className={styles.filePanelHeader}>
                  <h4 title={selectedDuplication?.secondFile.name}>{selectedDuplication?.secondFile.name}</h4>
                  <span className={styles.lineRange}>
                    Lines {selectedDuplication?.secondFile.start}-{selectedDuplication?.secondFile.end}
                  </span>
                </div>
                <div className={styles.codeViewerWrapper}>
                  <InlineCodeViewer
                    path={selectedDuplication?.secondFile.name}
                    line={selectedDuplication?.secondFile.start}
                    content={isLoadingFile ? 'Loading second file...' : secondFileContent}
                    highlightStart={selectedDuplication?.secondFile.start}
                    highlightEnd={selectedDuplication?.secondFile.end}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className={styles.emptyContainer}>
        <p>Click on a duplication to view the comparison</p>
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
          {type === 'duplications' ? (
            // Render duplications
            occurrences.map((duplication, index) => (
              <div 
                key={index} 
                className={`${styles.occurrenceItem} ${styles.clickable} ${styles.duplicationItem}`} 
                onClick={() => handleDuplicationClick(duplication)}
                title="Click to view duplicated code"
              >
                <div className={styles.duplicationHeader}>
                  <div className={styles.duplicationTitle}>
                    Code Duplication ({duplication.lines} lines)
                  </div>
                  <div className={styles.duplicationFormat}>
                    Format: {duplication.format}
                  </div>
                </div>
                
                <div className={styles.duplicationFiles}>
                  <div className={styles.duplicationFile}>
                    <div className={styles.fileName}>
                      {duplication.firstFile.name.split('/').pop()}
                    </div>
                    <div className={styles.location}>
                      Lines {duplication.firstFile.start}-{duplication.firstFile.end}
                    </div>
                    <div className={styles.filePath}>
                      {duplication.firstFile.name}
                    </div>
                  </div>
                  
                  <div className={styles.duplicationArrow}>↔</div>
                  
                  <div className={styles.duplicationFile}>
                    <div className={styles.fileName}>
                      {duplication.secondFile.name.split('/').pop()}
                    </div>
                    <div className={styles.location}>
                      Lines {duplication.secondFile.start}-{duplication.secondFile.end}
                    </div>
                    <div className={styles.filePath}>
                      {duplication.secondFile.name}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            // Render normal occurrences
            occurrences.map((occurrence, index) => (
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
            ))
          )}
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
      
      {(selectedDuplication || (isLoadingFile && selectedDuplication)) && (
        <div className={styles.duplicationViewer}>
          <div className={styles.duplicationViewerHeader}>
            <h3>Code Duplication Details</h3>
            <button onClick={handleCloseViewer} className={styles.closeButton}>
              ×
            </button>
          </div>
          
          <div className={styles.duplicationViewerContent}>
            <div className={styles.fileComparison}>
              <div className={styles.filePanel}>
                <div className={styles.filePanelHeader}>
                  <h4>{selectedDuplication?.firstFile.name.split('/').pop()}</h4>
                  <span className={styles.lineRange}>
                    Lines {selectedDuplication?.firstFile.start}-{selectedDuplication?.firstFile.end}
                  </span>
                </div>
                <CodeViewer
                  path={selectedDuplication?.firstFile.name}
                  line={selectedDuplication?.firstFile.start}
                  content={isLoadingFile ? 'Loading file...' : firstFileContent}
                  highlightStart={selectedDuplication?.firstFile.start}
                  highlightEnd={selectedDuplication?.firstFile.end}
                  showCloseButton={false}
                />
              </div>
              
              <div className={styles.filePanelSeparator}>
                <div className={styles.duplicateIndicator}>
                  <span>DUPLICATE</span>
                  <div className={styles.duplicateArrow}>↔</div>
                </div>
              </div>
              
              <div className={styles.filePanel}>
                <div className={styles.filePanelHeader}>
                  <h4>{selectedDuplication?.secondFile.name.split('/').pop()}</h4>
                  <span className={styles.lineRange}>
                    Lines {selectedDuplication?.secondFile.start}-{selectedDuplication?.secondFile.end}
                  </span>
                </div>
                <CodeViewer
                  path={selectedDuplication?.secondFile.name}
                  line={selectedDuplication?.secondFile.start}
                  content={isLoadingFile ? 'Loading file...' : secondFileContent}
                  highlightStart={selectedDuplication?.secondFile.start}
                  highlightEnd={selectedDuplication?.secondFile.end}
                  showCloseButton={false}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
