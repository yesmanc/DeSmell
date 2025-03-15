import { useActionState } from "react"
<<<<<<< HEAD
import { redirect, useNavigate } from 'react-router-dom'
=======
import { useNavigate } from 'react-router-dom'
>>>>>>> 9c61bd4 (feat(tests): update mocker)

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

const FileBrowser = ({ folders }) => {
  navigate = useNavigate()

  const [data, action, isPending] = useActionState(submitFolder, undefined)

  return (
    <form action={action}>
      <select name="folder" id="folder-select">
        {folders.map((folder, index) => (
          <option key={index} value={folder}>
            {folder}
          </option>
        ))}

      </select>
      <button type="submit">
        {isPending ? 'Loading...' : 'Submit'}
      </button>
    </form>
  )
}

const submitFolder = async (previous, formData) => {

  const response = await fetch(`${VITE_API_URL}/select-folder`, {
    method: 'POST',
<<<<<<< HEAD
    body: JSON.stringify(formData.get('folder')), 
=======
    body: JSON.stringify(formData.get('folder')),
>>>>>>> 9c61bd4 (feat(tests): update mocker)
    headers: {
      'Content-Type': 'application/json'
    }
  })

  if (!response.ok)
    throw new Error('Failed to submit form')

  const body = await response.json()

  localStorage.setItem('token', body.token)
  navigate('/dashboard')
  return response.json()
}

<<<<<<< HEAD
export default FileBrowser
=======
export default FileBrowser
>>>>>>> 9c61bd4 (feat(tests): update mocker)
