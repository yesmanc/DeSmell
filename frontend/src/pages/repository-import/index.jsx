import React, { useActionState } from 'react'
import styles from './style.module.css'
import clip from '/clip.svg'
import { useNavigate } from 'react-router-dom'

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

export default function RepositoryImport() {
  navigate = useNavigate()
  const [state, action, isPending] = useActionState(submitForm, undefined)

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

        <button className={styles.submit} type="submit" disabled={isPending}>
          {isPending ? 'Importing...' : 'Import'}
        </button>
      </form>

      {state && !state.success && (
        <div className={`message error`}>
          {state.message}
        </div>
      )}

      {state && state.success && (
        <div className={styles.success}>
          <div className={styles.successMessage}>
            Repository imported successfully!
          </div>
          <button 
            className={styles.continueButton}
            onClick={() => navigate(`/dashboard/${state.projectId}/overview`)}
          >
            Continue to Dashboard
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
    console.error('Error importing repository:', error)
    return {
      success: false,
      message: error.message || 'Failed to import repository'
    }
  }
}
