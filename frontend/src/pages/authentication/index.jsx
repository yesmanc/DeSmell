import React, { useActionState, useState } from 'react'
import styles from './style.module.css'
import { useNavigate } from 'react-router-dom'

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

export default function Authentication() {
  navigate = useNavigate()
  const [isLogin, setIsLogin] = useState(true)
  const [loginState, loginAction, isLoginPending] = useActionState(submitLogin, undefined)
  const [registerState, registerAction, isRegisterPending] = useActionState(submitRegister, undefined)
  
  const state = isLogin ? loginState : registerState
  const isPending = isLogin ? isLoginPending : isRegisterPending

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>
            {isLogin ? 'Welcome back' : 'Create account'}
          </h1>
          <p className={styles.description}>
            {isLogin 
              ? 'Enter your credentials to access your account'
              : 'Sign up for a new account to get started'
            }
          </p>
        </div>

        <div className={styles.tabContainer}>
          <button 
            onClick={() => setIsLogin(true)}
            className={`${styles.tabButton} ${isLogin ? styles.tabButtonActive : ''}`}
            type="button"
          >
            Login
          </button>
          <button 
            onClick={() => setIsLogin(false)}
            className={`${styles.tabButton} ${!isLogin ? styles.tabButtonActive : ''}`}
            type="button"
          >
            Register
          </button>
        </div>

        {isLogin ? (
          <form action={loginAction} className={styles.form}>
            <div className={styles.inputGroup}>
              <label htmlFor="login-username" className={styles.label}>
                Username
              </label>
              <input
                type="text"
                id="login-username"
                name="username"
                required
                className={styles.input}
                placeholder="Enter your username"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="login-password" className={styles.label}>
                Password
              </label>
              <input
                type="password"
                id="login-password"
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
        ) : (
          <form action={registerAction} className={styles.form}>
            <div className={styles.inputGroup}>
              <label htmlFor="register-username" className={styles.label}>
                Username
              </label>
              <input
                type="text"
                id="register-username"
                name="username"
                required
                className={styles.input}
                placeholder="Choose a username"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="register-email" className={styles.label}>
                Email (Optional)
              </label>
              <input
                type="email"
                id="register-email"
                name="email"
                className={styles.input}
                placeholder="Enter your email"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="register-password" className={styles.label}>
                Password
              </label>
              <input
                type="password"
                id="register-password"
                name="password"
                required
                className={styles.input}
                placeholder="Create a strong password"
                minLength="6"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="register-confirm-password" className={styles.label}>
                Confirm Password
              </label>
              <input
                type="password"
                id="register-confirm-password"
                name="confirmPassword"
                required
                className={styles.input}
                placeholder="Confirm your password"
                minLength="6"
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
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        )}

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
            {isLogin ? 'Login successful! Redirecting...' : 'Account created! Redirecting...'}
          </div>
        )}
      </div>
    </div>
  )
}

const submitLogin = async (previous, formData) => {
  try {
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
      return { 
        message: error.message || 'Login failed',
        success: false
      }
    }

    const body = await response.json()

    localStorage.setItem('token', body.token)
    navigate('/projects')
    return { success: true }
  } catch (error) {
    return { 
      message: 'Unable to connect to server. Please try again.',
      success: false
    }
  }
}

const submitRegister = async (previous, formData) => {
  // Validate password match
  const password = formData.get('password')
  const confirmPassword = formData.get('confirmPassword')
  
  if (password !== confirmPassword) {
    return { 
      message: 'Passwords do not match',
      success: false
    }
  }
  
  try {
    const userData = {
      username: formData.get('username'),
      password: formData.get('password'),
    }
    
    // Add email if provided
    const email = formData.get('email')
    if (email) {
      userData.email = email
    }
    
    const response = await fetch(`${VITE_API_URL}/auth/signup`, {
      method: 'POST',
      body: JSON.stringify(userData),
      headers: {
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      const error = await response.json()
      return { 
        message: error.message || 'Registration failed',
        success: false
      }
    }

    const body = await response.json()

    // Store token and redirect, similar to login
    localStorage.setItem('token', body.token)
    navigate('/projects')
    return { success: true }
  } catch (error) {
    return { 
      message: 'Unable to connect to server. Please try again.',
      success: false
    }
  }
}
