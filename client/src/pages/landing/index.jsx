import React, { useActionState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './style.module.css'
import clip from '/clip.svg'

const submitForm = async (formData) => {
  const response = await fetch('http://localhost:8080/clone-repo', {
    method: 'POST',
    body: JSON.stringify(formData),
    headers: {
      'Content-Type': 'application/json'
    }
  })

  if (!response.ok) 
    throw new Error('Failed to submit form')

  return response.json()
}

const formAction = async (previous, formData, navigate) => {
  try {
    const result = await submitForm(formData)

    navigate('/dashboard')

    return {
      success: true,
      message: 'Form submitted successfully!',
      data: result
    }

  } catch (error) {
    return {
      success: false,
      message: error.message
    }
  }
}

const inialState = {
  success: null,
  message: '',
  data: null
}

const Landing = () => {
  const navigate = useNavigate()

  const wrappedAction = async (previousState, formData) => {
    const url = formData.get('url')
    const payload = {url}

    return formAction(previousState, payload, navigate)
  }

  const [state, action, isPending] = useActionState(wrappedAction, inialState)


  return (
    <div className={styles.content}>
      <p>Import from Gitlab, Github</p>
      
      <form action={action}>
        <div className={styles.input}>
          <img src={clip} alt="Clip Icon" />      
          <input type="text" name='url' />
        </div>

        <button className={styles.submit} type="submit" disabled={isPending}>
          {isPending ? 'Importing...' : 'Import'}
        </button>
      </form>

      {state.message && !state.success && (
        <div className={`message error`}>
          {state.message}
        </div>
      )}
    </div>
  )
}

export default Landing