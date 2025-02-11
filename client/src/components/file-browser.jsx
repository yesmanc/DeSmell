import { useActionState } from "react"
import { redirect, useNavigate } from 'react-router-dom'

let navigate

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
  const response = await fetch('http://192.168.0.46:8080/select-folder', {
    method: 'POST',
    body: JSON.stringify(formData.get('folder')), 
    headers: {
      'Content-Type': 'application/json'
    }
  })

  if (!response.ok)
    throw new Error('Failed to submit form')

  navigate('/dashboard')
  return response.json()
}

export default FileBrowser