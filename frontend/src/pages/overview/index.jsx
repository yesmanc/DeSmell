import React, { useState } from 'react'
import styles from './style.module.css'
import { useOutletContext } from 'react-router-dom'
import Plot from 'react-plotly.js'

export default function Overview() {
  const { data } = useOutletContext()
  const [isExpanded, setIsExpanded] = useState(false)

  const treemapData = data["treemap"] || []
  
  const labels = treemapData.map(item => item.name ? item.name.split('/').pop() : 'Unknown')
  const parents = treemapData.map(() => '')
  const values = treemapData.map(item => item.size || item.count || 1)
  const ids = treemapData.map((item, index) => item.name || `item-${index}`)

  // Calculate code smell density ratios
  const codeSmellRatios = treemapData.map(item => {
    const codeSmells = item.count || 0
    const lines = item.num_lines || 1 // Avoid division by zero
    return codeSmells / lines
  })

  const maxRatio = Math.max(...codeSmellRatios)
  const minRatio = Math.min(...codeSmellRatios)

  const colors = codeSmellRatios.map(ratio => {
    const normalized = maxRatio > minRatio ? (ratio - minRatio) / (maxRatio - minRatio) : 0
    
    const blue = { r: 30, g: 64, b: 175 }    // #1e40af
    const orange = { r: 234, g: 88, b: 12 }  // #ea580c
    
    const r = Math.floor(blue.r + (orange.r - blue.r) * normalized)
    const g = Math.floor(blue.g + (orange.g - blue.g) * normalized)
    const b = Math.floor(blue.b + (orange.b - blue.b) * normalized)
    
    return `rgb(${r}, ${g}, ${b})`
  })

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
        <Plot
          data={[
            {
              type: 'treemap',
              labels: labels,
              parents: parents,
              values: values,
              ids: ids,
              marker: {
                colors: colors,
                colorscale: 'RdYlGn_r',
                showscale: false,
                line: {
                  width: 2,
                  color: 'white'
                }
              },
              textinfo: 'label+value',
              textfont: {
                size: 14,
              },
              pathbar: {
                visible: false
              }
            }
          ]}
          layout={{
            margin: { t: 0, l: 0, r: 0, b: 0 },
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            autosize: true
          }}
          config={{
            displayModeBar: false,
            responsive: true
          }}
          style={{
            width: '100%',
            height: '100%'
          }}
          useResizeHandler={true}
        />
      </div>
    </section>
  );
}
