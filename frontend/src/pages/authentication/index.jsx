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
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.description}>
            Enter your credentials to access your account
          </p>
        </div>
        
        <form action={action} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="username" className={styles.label}>
              Username
            </label>
            <input 
              type="text" 
              id="username" 
              name="username" 
              required 
              className={styles.input}
              placeholder="Enter your username"
            />
          </div>
          
          <div className={styles.inputGroup}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <input 
              type="password" 
              id="password" 
              name="password" 
              required 
              className={styles.input}
              placeholder="Enter your password"
            />
          </div>
          
          <button 
            className={`${styles.button} ${isPending ? styles.buttonDisabled : ''}`} 
            type="submit" 
            disabled={isPending}
          >
            {isPending ? (
              <>
                <span className={styles.spinner}></span>
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        {state && !state.success && (
          <div className={styles.alertError}>
            <svg className={styles.alertIcon} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {state.message}
          </div>
        )}

        {state && state.success && (
          <div className={styles.alertSuccess}>
            <svg className={styles.alertIcon} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Login successful! Redirecting...
          </div>
        )}
      </div>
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
