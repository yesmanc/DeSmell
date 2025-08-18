import { useState, useEffect } from "react"

export const useFetch = (url, options, dependencies) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const setters = [setData, setLoading, setError]

  useEffect(() => {
    fetchData(setters, url, options)
  }, [url, ...(dependencies || [])])

  return { data, loading, error }
}

const fetchData = async (setters, url, options = {}) => {
  const [setData, setLoading, setError] = setters

  try {
    const response = await fetch(url, options)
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
