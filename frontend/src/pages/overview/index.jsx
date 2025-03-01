import React from 'react'
import styles from './style.module.css'
import { useOutletContext } from 'react-router-dom'

export default function Overview() {
  const { data } = useOutletContext()

  const topFive = Object.entries(data["data"])
    .sort(([, a], [, b]) => b.counter - a.counter)
    .slice(0, 5)

  return (
    <section>
      <div>Block 1</div>
      <div className={styles.leadboard}>
        <h3>MOST RECURRENT CODE SMELLS</h3>
        <ol>
          {topFive.map(([key, value]) => (
            <li key={key}>
              {value["message"].replaceAll('-', ' ')}: {value["counter"]}
            </li>
          ))}
        </ol>
      </div>
      <div>Block 3</div>
      <div>Block 4</div>
      <div>Block 5</div>
      <div>Block 6</div>
    </section>
  );
}