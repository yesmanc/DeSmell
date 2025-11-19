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

  return (
    <div className={styles.content}>
      <div className={styles.header}>
        <h2 className={styles.title}>Import Repository</h2>
        <p className={styles.description}>Enter the Git repository URL from GitHub or GitLab</p>
      </div>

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

        <button className={styles.submit} type="submit" disabled={isLoading}>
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
        disabled={isLoading}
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

      {displayState && displayState.success && (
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
      )}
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
