import { useActionState } from "react"
import { useNavigate } from 'react-router-dom'

const VITE_API_URL = import.meta.env.VITE_API_URL
let navigate = undefined

export default function FileBrowser({ folders, projectId }) {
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
      <input type="hidden" name="projectId" value={projectId} />
      <button type="submit">
        {isPending ? 'Loading...' : 'Submit'}
      </button>
    </form>
  )
}

const submitFolder = async (previous, formData) => {
  const token = localStorage.getItem('token')
  const response = await fetch(`${VITE_API_URL}/project/select-folder`, {
    method: 'POST',
    body: JSON.stringify({
      "folder": formData.get('folder'),
      "projectId": formData.get('projectId'),
    }),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  })

  if (!response.ok)
    throw new Error('Failed to submit form')

  navigate(`/dashboard/${formData.get('projectId')}/overview`)
  return response.json()
}
