import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './style.module.css';
import github from '/github.svg'
import { useFetch } from '../../hooks/useFetch'

const VITE_API_URL = import.meta.env.VITE_API_URL

let navigate = null
export default function Projects() {
  navigate = useNavigate()
  const [deletingProject, setDeletingProject] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [expandedDescriptions, setExpandedDescriptions] = useState(new Set())
  const [showLimitWarning, setShowLimitWarning] = useState(false)

  const token = localStorage.getItem('token')
  const request = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  }
  const response = useFetch(`${VITE_API_URL}/project/get-projects`, request, [refreshTrigger])

  const handleDeleteProject = async (project) => {
    setProjectToDelete(project)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (!projectToDelete) return

    setDeletingProject(projectToDelete.id)
    setShowDeleteModal(false)

    try {
      const response = await fetch(`${VITE_API_URL}/project/${projectToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Trigger a refresh of the projects list
        setRefreshTrigger(prev => prev + 1)
      } else {
        alert(data.message || 'Failed to delete project')
      }
    } catch (error) {
      alert('Failed to delete project. Please try again.')
    } finally {
      setDeletingProject(null)
      setProjectToDelete(null)
    }
  }

  const cancelDelete = () => {
    setShowDeleteModal(false)
    setProjectToDelete(null)
  }

  const toggleDescription = (projectId) => {
    setExpandedDescriptions(prev => {
      const newSet = new Set(prev)
      if (newSet.has(projectId)) {
        newSet.delete(projectId)
      } else {
        newSet.add(projectId)
      }
      return newSet
    })
  }

  const getDisplayDescription = (description, projectId) => {
    const MAX_LENGTH = 120
    if (!description || description === 'No description available') {
      return 'No description available'
    }
    
    const isExpanded = expandedDescriptions.has(projectId)
    
    if (description.length <= MAX_LENGTH) {
      return description
    }
    
    if (isExpanded) {
      return description
    }
    
    return description.substring(0, MAX_LENGTH) + '...'
  }

  const handleAddProject = () => {
    const projectCount = response.data?.projects?.length || 0
    if (projectCount >= 6) {
      setShowLimitWarning(true)
    } else {
      navigate('/repository-import')
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button className={styles.backButton} onClick={() => navigate('/')}>
            <svg className={styles.backIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Home
          </button>
          <div className={styles.headerContent}>
            <h1 className={styles.title}>Projects</h1>
            <p className={styles.description}>
              Manage and monitor your development projects
            </p>
          </div>
        </div>
        <button className={styles.addButton} onClick={handleAddProject}>
          <svg className={styles.addIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Project
        </button>
      </div>

      <div className={styles.content}>
        {response.loading && (
          <div className={styles.loading}>
            <div className={styles.spinner}></div>
            <p>Loading projects...</p>
          </div>
        )}

        {response.error && (
          <div className={styles.error}>
            <svg className={styles.errorIcon} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div>
              <h3>Error loading projects</h3>
              <p>There was a problem fetching your projects. Please try again.</p>
            </div>
          </div>
        )}

        {response.data && response.data['projects'] && response.data['projects'].length === 0 && (
          <div className={styles.emptyState}>
            <svg className={styles.emptyIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <h3>No projects yet</h3>
            <p>Get started by creating your first project</p>
            <button className={styles.emptyButton} onClick={handleAddProject}>
              Create Project
            </button>
          </div>
        )}

        {response.data && response.data['projects'] && response.data['projects'].length > 0 && (
          <div className={styles.projectGrid}>
            {response.data['projects'].map(project => (
              <div key={project['id']} className={styles.projectCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.projectIcon}>
                    <img src={github} alt="GitHub" height={20} width={20} />
                  </div>
                  <div className={styles.cardActions}>
                    <button 
                      className={styles.deleteButton}
                      onClick={() => handleDeleteProject(project)}
                      disabled={deletingProject === project.id}
                      title="Delete project"
                    >
                      {deletingProject === project.id ? (
                        <div className={styles.deleteSpinner}></div>
                      ) : (
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1-1H9a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className={styles.cardContent}>
                  <h3 className={styles.projectName}>{project['name']}</h3>
                  <p className={styles.projectDescription}>
                    {getDisplayDescription(project['description'], project['id'])}
                    {project['description'] && project['description'] !== 'No description available' && project['description'].length > 120 && (
                      <button 
                        className={styles.readMoreButton}
                        onClick={() => toggleDescription(project['id'])}
                      >
                        {expandedDescriptions.has(project['id']) ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </p>
                </div>

                <div className={styles.cardFooter}>
                  <a
                    href={`/dashboard/${project['id']}`}
                    className={styles.viewButton}
                  >
                    View Project
                    <svg className={styles.buttonIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Delete Project</h3>
              <button onClick={cancelDelete} className={styles.modalCloseButton}>
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.warningIcon}>
                <svg fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <p>
                Are you sure you want to delete <strong>"{projectToDelete?.name}"</strong>?
              </p>
              <p className={styles.warningText}>
                This action cannot be undone. All project data and files will be permanently removed.
              </p>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={cancelDelete} className={styles.cancelButton}>
                Cancel
              </button>
              <button onClick={confirmDelete} className={styles.confirmDeleteButton}>
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Project Limit Warning Modal */}
      {showLimitWarning && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Project Limit Reached</h3>
              <button onClick={() => setShowLimitWarning(false)} className={styles.modalCloseButton}>
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.warningIcon}>
                <svg fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <p>
                You have reached the maximum limit of <strong>6 projects</strong>.
              </p>
              <p className={styles.warningText}>
                Please delete an existing project before creating a new one.
              </p>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowLimitWarning(false)} className={styles.cancelButton}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const onClickButton = (e) => {
  navigate('/repository-import')
}
