import { useActionState, useState, useEffect } from "react"
import { useNavigate } from 'react-router-dom'
import styles from './style.module.css'

const VITE_API_URL = import.meta.env.VITE_API_URL
// Create a global navigation function that will be set by the component
let globalNavigate = null

export default function FileBrowser({ folders, projectId }) {
  const navigate = useNavigate()
  const [selectedFolder, setSelectedFolder] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredFolders, setFilteredFolders] = useState([])
  const [error, setError] = useState(null)
  
  // Set the global navigation function for use in submitFolder
  globalNavigate = navigate
  
  const [data, action, isPending] = useActionState(submitFolder, undefined)
  
  // Filter folders based on search term
  useEffect(() => {
    if (!folders) return
    
    if (searchTerm.trim() === '') {
      setFilteredFolders(folders)
    } else {
      const filtered = folders.filter(folder => 
        folder.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredFolders(filtered)
    }
  }, [searchTerm, folders])
  
  // Set initial selected folder
  useEffect(() => {
    if (filteredFolders && filteredFolders.length > 0) {
      setSelectedFolder(filteredFolders[0])
    }
  }, [filteredFolders])

  // Handle folder change
  const handleFolderChange = (e) => {
    setSelectedFolder(e.target.value)
  }
  
  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value)
  }
  
  // Clear error on selection change
  useEffect(() => {
    if (error) setError(null)
  }, [selectedFolder])
  
  // Handle response data and display any errors
  useEffect(() => {
    if (data && data.error) {
      setError(data.error)
    }
  }, [data])
  
  return (
    <div className={styles['file-browser']}>
      <h3 className={styles['file-browser-title']}>File Browser</h3>
      
      <div className={styles['file-browser-search']}>
        <input
          type="text"
          placeholder="Search folders..."
          value={searchTerm}
          onChange={handleSearchChange}
          aria-label="Search folders"
          className={styles['file-browser-search-input']}
        />
        {searchTerm && (
          <button 
            className={styles['file-browser-search-clear']}
            onClick={() => setSearchTerm('')}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>
      
      <form 
        action={action} 
        className={styles['file-browser-form']}
        onSubmit={(e) => {
          // This is a fallback if the action doesn't trigger
          if (!action) {
            e.preventDefault()
            
            // Manual folder submission
            if (selectedFolder && projectId) {
              const token = localStorage.getItem('token')
              
              fetch(`${VITE_API_URL}/project/select-folder`, {
                method: 'POST',
                body: JSON.stringify({
                  folder: selectedFolder,
                  projectId: projectId
                }),
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                }
              })
              .then(response => {
                if (response.ok) {
                  navigate(`/dashboard/${projectId}/overview`)
                } else if (response.status === 401) {
                  navigate('/auth')
                } else {
                  setError('Failed to open folder. Please try again.')
                }
              })
              .catch(err => {
                setError(err.message || 'An error occurred while opening the folder')
              })
            }
          }
        }}
      >
        <div className={styles['file-browser-select-container']}>
          <label htmlFor="folder-select" className={styles['file-browser-label']}>
            Select Folder:
          </label>
          <select 
            name="folder" 
            id="folder-select"
            value={selectedFolder}
            onChange={handleFolderChange}
            className={styles['file-browser-select']}
            disabled={isPending || !filteredFolders.length}
          >
            {filteredFolders.length > 0 ? (
              filteredFolders.map((folder, index) => (
                <option key={index} value={folder}>
                  {folder}
                </option>
              ))
            ) : (
              <option value="">No folders found</option>
            )}
          </select>
        </div>
        
        <input type="hidden" name="projectId" value={projectId} />
        
        <button 
          type="submit" 
          className={`${styles['file-browser-button']} ${isPending ? styles.loading : ''}`}
          disabled={isPending || !filteredFolders.length}
          onClick={(e) => {
            // This is a backup method in case the form action doesn't work
            if (isPending || !filteredFolders.length) {
              e.preventDefault()
              return
            }
            // We'll let the form submission handle it normally
          }}
        >
          {isPending ? (
            <>
              <span className={styles['file-browser-spinner']}></span>
              <span>Processing...</span>
            </>
          ) : (
            'Open Folder'
          )}
        </button>
      </form>
      
      {error && (
        <div className={styles['file-browser-error']}>
          <p>{error}</p>
        </div>
      )}
      
      {filteredFolders.length === 0 && searchTerm && (
        <div className={styles['file-browser-no-results']}>
          No folders match your search
        </div>
      )}
      
      <div className={styles['file-browser-info']}>
        <p>Total folders: {folders ? folders.length : 0}</p>
        {searchTerm && (
          <p>Matching folders: {filteredFolders.length}</p>
        )}
      </div>
    </div>
  )
}

const submitFolder = async (previous, formData) => {
  try {
    const token = localStorage.getItem('token')
    
    if (!token) {
      // Redirect to login if token doesn't exist
      if (globalNavigate) globalNavigate('/auth')
      return { error: 'Authentication required', success: false }
    }
    
    const folder = formData.get('folder')
    const projectId = formData.get('projectId')
    
    if (!folder || folder === '') {
      return { error: 'Please select a folder', success: false }
    }
    
    console.log('Submitting folder:', folder, 'for project:', projectId)
    
    const response = await fetch(`${VITE_API_URL}/project/select-folder`, {
      method: 'POST',
      body: JSON.stringify({
        folder,
        projectId,
      }),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      // Handle different error status codes
      if (response.status === 401) {
        if (globalNavigate) globalNavigate('/auth')
        return { error: 'Session expired. Please login again.', success: false }
      }
      
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || 'Failed to open the selected folder')
    }

    const data = await response.json()
    console.log('Response data:', data)
    
    // Navigate to the dashboard overview with the selected folder
    if (globalNavigate) globalNavigate(`/dashboard/${projectId}/overview`)
    return { ...data, success: true }
  } catch (error) {
    console.error('Folder selection error:', error)
    return { 
      error: error.message || 'An unexpected error occurred',
      success: false
    }
  }
}
