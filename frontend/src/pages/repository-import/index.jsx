import React, { useActionState, useState } from 'react'
import styles from './style.module.css'
import clip from '/clip.svg'
import { useNavigate } from 'react-router-dom'

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

export default function RepositoryImport() {
  navigate = useNavigate()
  const [state, action, isPending] = useActionState(submitForm, undefined)
  const [isSampleLoading, setIsSampleLoading] = useState(false)
  const [sampleState, setSampleState] = useState(null)
  const [projectCount, setProjectCount] = useState(null)
  const [isCheckingLimit, setIsCheckingLimit] = useState(true)

  // Check project count on mount
  React.useEffect(() => {
    const fetchProjectCount = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch(`${VITE_API_URL}/project/get-projects`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        })
        if (response.ok) {
          const data = await response.json()
          setProjectCount(data.projects?.length || 0)
        }
      } catch (error) {
        console.error('Failed to fetch project count:', error)
      } finally {
        setIsCheckingLimit(false)
      }
    }
    fetchProjectCount()
  }, [])

  const handleSampleProject = async () => {
    setIsSampleLoading(true)
    setSampleState(null)
    
    try {
      const token = localStorage.getItem('token')
      const cloneResponse = await fetch(`${VITE_API_URL}/project/clone-repo`, {
        method: 'POST',
        body: JSON.stringify({
          "url": 'https://github.com/AI4Finance-Foundation/FinRL',
        }),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })

      if (!cloneResponse.ok) {
        const errorData = await cloneResponse.json().catch(() => ({}))
        throw new Error(errorData.message || 'Failed to import repository')
      }

      const cloneData = await cloneResponse.json()
      setSampleState({ 
        success: true,
        projectId: cloneData.projectId
      })
    } catch (error) {
      setSampleState({
        success: false,
        message: error.message || 'Failed to import repository'
      })
    } finally {
      setIsSampleLoading(false)
    }
  }

  const isLoading = isPending || isSampleLoading
  const displayState = sampleState || state
  const hasReachedLimit = projectCount !== null && projectCount >= 6

  return (
    <div className={styles.content}>
      <div className={styles.header}>
        <h2 className={styles.title}>Import Repository</h2>
        <p className={styles.description}>Enter the Git repository URL from GitHub or GitLab</p>
      </div>

      {/* Project Limit Warning */}
      {hasReachedLimit && (
        <div className={styles.limitWarning}>
          <div className={styles.limitWarningIcon}>
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className={styles.limitWarningContent}>
            <h4>Project Limit Reached</h4>
            <p>You have reached the maximum limit of 6 projects. Please delete an existing project before creating a new one.</p>
          </div>
        </div>
      )}

      <div className={styles.mainContainer}>
        <div className={styles.formSection}>
          <form action={action}>
        <div className={styles.inputGroup}>
          <label htmlFor="repo-url" className={styles.label}>
            Repository URL
          </label>
          <div className={styles.input}>
            <img src={clip} alt="Clip Icon" />
            <input 
              type="text" 
              id="repo-url"
              name='url' 
              placeholder="https://github.com/username/repository.git"
              required
            />
          </div>
          <p className={styles.hint}>
            Example: https://github.com/username/repo.git or https://gitlab.com/username/repo.git
          </p>
        </div>

        <button className={styles.submit} type="submit" disabled={isLoading || hasReachedLimit}>
          {isPending ? 'Importing...' : 'Import'}
        </button>
          </form>

          {/* Divider */}
          <div className={styles.divider}>
            <span className={styles.dividerText}>or</span>
          </div>

          {/* Sample Project Button */}
          <button 
            className={styles.sampleButton}
            onClick={handleSampleProject}
            disabled={isLoading || hasReachedLimit}
            type="button"
          >
            {isSampleLoading ? (
              <>
                <span className={styles.spinner}></span>
                Importing Sample Project...
              </>
            ) : (
              <>
                <svg className={styles.sampleIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Try Sample Project (FinRL)
              </>
            )}
          </button>

          {displayState && !displayState.success && (
            <div className={`message error`}>
              {displayState.message}
            </div>
          )}
        </div>

        {displayState && displayState.success && (
          <div className={styles.successSection}>
            <div className={styles.success}>
              <div className={styles.successIcon}>
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className={styles.successContent}>
                <h3 className={styles.successTitle}>Import Successful!</h3>
                <p className={styles.successMessage}>
                  Your repository has been imported and is ready to analyze.
                </p>
              </div>
              <button 
                className={styles.continueButton}
                onClick={() => navigate(`/dashboard/${displayState.projectId}/overview`)}
              >
                View Dashboard
                <svg className={styles.arrowIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const submitForm = async (previous, formData) => {
  try {
    const token = localStorage.getItem('token')
    // First clone the repository
    const cloneResponse = await fetch(`${VITE_API_URL}/project/clone-repo`, {
      method: 'POST',
      body: JSON.stringify({
        "url": formData.get('url'),
      }),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })

    if (!cloneResponse.ok) {
      const errorData = await cloneResponse.json().catch(() => ({}))
      throw new Error(errorData.message || 'Failed to import repository')
    }

    const cloneData = await cloneResponse.json()
    
    // Return success with project ID (no folder selection needed anymore)
    return { 
      success: true,
      projectId: cloneData.projectId
    }
  } catch (error) {
    return {
      success: false,
      message: error.message || 'Failed to import repository'
    }
  }
}
