import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './style.module.css';
import github from '/github.svg'
import { useFetch } from '../../components/hooks/useFetch'

const VITE_API_URL = import.meta.env.VITE_API_URL

let navigate = null
export default function Projects() {
  navigate = useNavigate()

  const token = localStorage.getItem('token')
  const request = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  }
  const response = useFetch(`${VITE_API_URL}/project/get-projects`, request)

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Projects</h1>
          <p className={styles.description}>
            Manage and monitor your development projects
          </p>
        </div>
        <button className={styles.addButton} onClick={onClickButton}>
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
            <button className={styles.emptyButton} onClick={onClickButton}>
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
                    <img src={github} alt="GitHub" height={20} width={20}/>
                  </div>
                  <div className={styles.cardActions}>
                    <button className={styles.actionButton}>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                      </svg>
                    </button>
                  </div>
                </div>
                
                <div className={styles.cardContent}>
                  <h3 className={styles.projectName}>{project['name']}</h3>
                  <p className={styles.projectDescription}>
                    {project['description'] || 'No description available'}
                  </p>
                </div>

                <div className={styles.cardFooter}>
                  <div className={styles.projectMeta}>
                    <span className={styles.metaItem}>
                      <svg className={styles.metaIcon} fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                      </svg>
                      {project['created_at'] ? new Date(project['created_at']).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>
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
    </div>
  );
};

const onClickButton = (e) => {
  navigate('/')
}
