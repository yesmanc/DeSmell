import React, { useActionState } from 'react'
import styles from './style.module.css'
import clip from '/clip.svg'
import FileBrowser from '../../components/file-browser'
import { useNavigate } from 'react-router-dom'

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

export default function Landing() {
  navigate = useNavigate()
  const [state, action, isPending] = useActionState(submitForm, undefined)

  return (
    <div className={styles.content}>
      <p>Import from Gitlab, Github</p>
<<<<<<< HEAD
      
      <form action={action}>
        <div className={styles.input}>
          <img src={clip} alt="Clip Icon" />      
=======

      <form action={action}>
        <div className={styles.input}>
          <img src={clip} alt="Clip Icon" />
>>>>>>> 9c61bd4 (feat(tests): update mocker)
          <input type="text" name='url' />
        </div>

        <button className={styles.submit} type="submit" disabled={isPending}>
          {isPending ? 'Importing...' : 'Import'}
        </button>
      </form>

      {state && !state.success && (
        <div className={`message error`}>
          {state.message}
        </div>
      )}

      {state && state.success && (
        <FileBrowser folders={state.dirs} />
      )}
    </div>
  )
<<<<<<< HEAD
} 
=======
}
>>>>>>> 9c61bd4 (feat(tests): update mocker)

const submitForm = async (previous, formData) => {
  const response = await fetch(`${VITE_API_URL}/clone-repo`, {
    method: 'POST',
    body: JSON.stringify({ 'url': formData.get('url') }),
    headers: {
      'Content-Type': 'application/json'
    }
  })

<<<<<<< HEAD
  if (!response.ok) 
    throw new Error('Failed to submit form')

  return response.json()  
}
=======
  if (!response.ok)
    throw new Error('Failed to submit form')

  return response.json()
}
>>>>>>> 9c61bd4 (feat(tests): update mocker)
