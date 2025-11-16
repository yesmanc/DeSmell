import { useEffect, useState } from 'react'
import { Outlet, NavLink, useParams, useNavigate } from 'react-router-dom'
import styles from './style.module.css'
import desmell from '/desmell.png'
import { useFetch } from '../../hooks/useFetch'

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function Dashboard() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  console.log(projectId)
  const token = localStorage.getItem('token')
  const request = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  }
  const projectData = useFetch(`${VITE_API_URL}/metric/get-infos/${projectId}`, request)
  const pylintData = useFetch(`${VITE_API_URL}/metric/get-data/${projectId}`, request)

  const handleBackToProjects = () => {
    navigate('/projects')
  }

  const repositoryUrl = projectData.data?.repository_url

  return (
    <div className={styles.content}>
      <header>
        <div>
          <img src={desmell} alt="DeSmell Logo" />
          <div className={styles.headerButtons}>
            <button 
              onClick={handleBackToProjects}
              className={styles.backButton}
            >
              ← Back to Projects
            </button>
            {repositoryUrl && (
              <a 
                href={repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.repoButton}
              >
                <svg className={styles.repoIcon} fill="currentColor" viewBox="0 0 20 20">
                  <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                  <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
                </svg>
                View on {repositoryUrl.includes('github.com') ? 'GitHub' : 'GitLab'}
              </a>
            )}
          </div>
        </div>

        <nav>
          <NavLink to={`/dashboard/${projectId}/overview`} className={({ isActive }) => isActive ? styles.active : ''}>
            OVERVIEW
          </NavLink>

          <NavLink to={`/dashboard/${projectId}/modules`} className={({ isActive }) => isActive ? styles.active : ''}>
            MODULES
          </NavLink>
          
          <NavLink to={`/dashboard/${projectId}/quality-settings`} className={({ isActive }) => isActive ? styles.active : ''}>
            QUALITY SETTINGS
          </NavLink>
        </nav>
      </header>
      {pylintData.loading ? <h1>Loading</h1> : pylintData.data && <Outlet context={{ 'data': pylintData.data, 'project': projectData.data }} />}
    </div>
  )
}
