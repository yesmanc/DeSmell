import { Outlet, NavLink } from 'react-router-dom'
import styles from './style.module.css'

const Dashboard = () => {
  return (
    <div className={styles.content}>
      <header>
        <div>
          <span>icon</span>
          <p>DSML Project</p>
        </div>

        <nav>
          <NavLink to="/dashboard/overview" className={({ isActive }) => isActive ? styles.active : ''} >
            OVERVIEW
          </NavLink>

          <NavLink to="/dashboard/modules" className={({ isActive }) => isActive ? styles.active : ''}>
            MODULES
          </NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  )
}

export default Dashboard