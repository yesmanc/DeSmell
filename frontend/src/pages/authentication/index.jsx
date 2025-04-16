import React, { useActionState } from 'react'
import styles from './style.module.css'
import { useNavigate } from 'react-router-dom'

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

export default function Login() {
  navigate = useNavigate()
  const [state, action, isPending] = useActionState(submitLogin, undefined)

  return (
    <div className={styles.container}>
      <h3>Login Page</h3>
      <form action={action}>
        <div className={styles.input}>
          <label htmlFor="username">Username</label>
          <input type="text" id="username" name="username" required />
        </div>
        <div className={styles.input}>
          <label htmlFor="password">Password</label>
          <input type="password" id="password" name="password" required />
        </div>
        <button className={styles.submit} type="submit" disabled={isPending}>
          {isPending ? 'Logging in...' : 'Login'}
        </button>
      </form>

      {state && !state.success && (
        <div className={`message error`}>
          {state.message}
        </div>
      )}

      {state && state.success && (
        <div className={`message success`}>
          Login successful! Redirecting...
        </div>
      )}
    </div>
  )
}

const submitLogin = async (previous, formData) => {
  const response = await fetch(`${VITE_API_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({
      username: formData.get('username'),
      password: formData.get('password'),
    }),
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || 'Login failed')
  }

  const body = await response.json()

  localStorage.setItem('token', body.token)
  navigate('/projects')
  return response.json()
}
