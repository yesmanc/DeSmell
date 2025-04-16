import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './style.module.css';
import { useFetch } from '../../components/hooks/useFetch'

const VITE_API_URL = import.meta.env.VITE_API_URL

let navigate = null
export default function Projects() {
  navigate = useNavigate()
  const request = {
    method: 'POST',
    body: JSON.stringify({
      token: localStorage.getItem('token')
    }),
    headers: {
      'Content-Type': 'application/json',
    },
  }
  const response = useFetch(`${VITE_API_URL}/project/get-projects`, request)

  return (
    <div className={styles.container}>
      <h1>Projects Page</h1>
      <button onClick={onClickButton}>Add project</button>

      {response.data && response.data['projects'].map(e => {
        return (
          <p key={e['name']}>{e['name']}</p>
        )
      })}
    </div>
  );
};

const onClickButton = (e) => {
  navigate('/')
}
