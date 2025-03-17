import { useEffect, useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import styles from './style.module.css'
import github from '/github.svg'

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function Dashboard() {
  const projectData = useFetch(`${VITE_API_URL}/get-infos`)
  const pylintData = useFetch(`${VITE_API_URL}/get-data`)

  return (
    <div className={styles.content}>
      <header>
        <div>
          <img src={github} alt="GitHub" />
          <p>{projectData && projectData.data && projectData.data['project-name']}</p>
        </div>

        <nav>
          <NavLink to="/dashboard/overview" className={({ isActive }) => isActive ? styles.active : ''}>
            OVERVIEW
          </NavLink>

          <NavLink to="/dashboard/modules" className={({ isActive }) => isActive ? styles.active : ''}>
            MODULES
          </NavLink>
        </nav>
      </header>
      {pylintData.loading ? <h1>Loading</h1> : pylintData.data && <Outlet context={{ 'data': pylintData.data }} />}
    </div>
  )
}

const useFetch = (url) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const setters = [setData, setLoading, setError]

  useEffect(() => { fetchData(url, ...setters) }, [url])

  return { data, loading, error }
}

const fetchData = async (url, setData, setLoading, setError) => {
  try {
    const my_token = localStorage.getItem('token')
    const request = {
      method: 'POST',
      body: JSON.stringify({ token: my_token }),
      headers: {
        'Content-Type': 'application/json',
      },
    }

    let response = await fetch(url, request)
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    const result = await response.json()
    console.log(result)
    setData(result)
  } catch (err) {
    setError(err.message)
  } finally {
    setLoading(false)
  }
}
