import { useState } from 'react'
import styles from './style.module.css'
import { useOutletContext } from 'react-router-dom'
import Treemap from '../../components/Treemap'

export default function Overview() {
  const { data } = useOutletContext()
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <section className={styles.overview}>
      <div className={styles.block}>
        <h3>SCORE</h3>
      </div>

      <div className={styles.leadboard}>
        <h3>MOST RECURRENT CODE SMELLS</h3>
        <ol>
          {data["code_smells"].map(value => {
            const { name, count } = value
            return (
              <li key={name}>
                {name.replaceAll('-', ' ')} - {count}
              </li>
            )
          })}
        </ol>
      </div>

      <div className={styles.leadboard}>
        <h3>MOST PROBLEMATIC MODULES</h3>
        <ol>
          {data["modules"].map(value => {
            const { module, count } = value
            let name_module = module.split('/')
            return (
              <li key={module}>
                {name_module[name_module.length - 1]} - {count}
              </li>
            )
          })}
        </ol>
      </div>

      <div className={styles.block}>
        <h3>DUPLICATED CODE</h3>
      </div>

      <div className={styles.leadboard}>
        <h3>SIZE MEASURES</h3>
        <ol>
          <li key='1'>Number of lines - {data["raw"][0]}</li>
          <li key='2'>Number of classes - {data["raw"][1]}</li>
          <li key='3'>Number of functions - {data["raw"][2]}</li>
        </ol>
      </div>

      <div
        className={`${styles.block} ${isExpanded ? styles.expanded : ''}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3>TREEMAP</h3>
        <Treemap 
          data={data["treemap"]} 
          showColorbar={true}
        />
      </div>
    </section>
  );
}
