import { useEffect, useState } from 'react'
import { Outlet, NavLink, useParams } from 'react-router-dom'
import styles from './style.module.css'
import github from '/github.svg'
import { useFetch } from '../../components/hooks/useFetch'

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function Dashboard() {
  const { projectId } = useParams()
  console.log(projectId)
  const token = localStorage.getItem('token')
  const request = {
    method: 'POST',
    body: JSON.stringify({
      "projectId": projectId,
    }),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  }
  const projectData = useFetch(`${VITE_API_URL}/metric/get-infos`, request)
  const pylintData = useFetch(`${VITE_API_URL}/metric/get-data`, request)

  return (
    <div className={styles.content}>
      <header>
        <div>
          <img src={github} alt="GitHub" />
          <p>{projectData && projectData.data && projectData.data['project-name']}</p>
        </div>

        <nav>
          <NavLink to={`/dashboard/${projectId}/overview`} className={({ isActive }) => isActive ? styles.active : ''}>
            OVERVIEW
          </NavLink>

          <NavLink to={`/dashboard/${projectId}/modules`} className={({ isActive }) => isActive ? styles.active : ''}>
            MODULES
          </NavLink>
        </nav>
      </header>
      {pylintData.loading ? <h1>Loading</h1> : pylintData.data && <Outlet context={{ 'data': pylintData.data }} />}
    </div>
  )
}
