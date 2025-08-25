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

  return (
    <div className={styles.content}>
      <header>
        <div>
          <img src={desmell} alt="DeSmell Logo" />
          <button 
            onClick={handleBackToProjects}
            className={styles.backButton}
          >
            ← Back to Projects
          </button>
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
