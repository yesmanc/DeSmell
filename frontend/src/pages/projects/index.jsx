import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './style.module.css';
import { useFetch } from '../../components/hooks/useFetch'

const VITE_API_URL = import.meta.env.VITE_API_URL

let navigate = null
export default function Projects() {
  navigate = useNavigate()

  const token = localStorage.getItem('token')
  const request = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  }
  const response = useFetch(`${VITE_API_URL}/project/get-projects`, request)

  return (
    <div className={styles.container}>
      <h1>Projects Page</h1>
      <button onClick={onClickButton}>Add project</button>

      {response.data && response.data['projects'].map(e => {
        return (
          <a key={e['name']} href={`/dashboard/${e['name']}`}>{e['name']}</a>
        )
      })}
    </div>
  );
};

const onClickButton = (e) => {
  navigate('/')
}
