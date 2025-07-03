import React, { useState } from 'react'
import styles from './style.module.css'
import { useOutletContext } from 'react-router-dom'
import Plot from 'react-plotly.js'

export default function Overview() {
  const { data } = useOutletContext()
  const [isExpanded, setIsExpanded] = useState(false)

  const treemapData = data["treemap"] || []
  
  const labels = treemapData.map(item => {
    const fileName = item.name ? item.name.split('/').pop() : 'Unknown'
    const codeSmells = item.count || 0
    const lines = item.num_lines || 0
    return `${fileName}<br>${codeSmells} smells<br>${lines} lines`
  })
  
  const parents = treemapData.map(() => '')
  const values = treemapData.map(item => item.num_lines || 1)
  const ids = treemapData.map((item, index) => item.name || `item-${index}`)

  // Create detailed hover text
  const hoverText = treemapData.map(item => {
    const fileName = item.name ? item.name.split('/').pop() : 'Unknown'
    const fullPath = item.name || 'Unknown path'
    const codeSmells = item.count || 0
    const lines = item.num_lines || 0
    const functions = item.num_functions || 0
    const classes = item.num_classes || 0
    const density = lines > 0 ? (codeSmells / lines * 100).toFixed(2) : '0.00'
    
    return `<b>${fileName}</b><br>` +
           `Path: ${fullPath}<br>` +
           `Code Smells: ${codeSmells}<br>` +
           `Lines: ${lines}<br>` +
           `Functions: ${functions}<br>` +
           `Classes: ${classes}<br>` +
           `Smell Density: ${density}%`
  })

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
    
    const blue = { r: 12, g: 123, b: 220 }
    const orange = { r: 255, g: 194, b: 10 }
    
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
              text: hoverText,
              hovertemplate: '%{text}<extra></extra>',
              marker: {
                colors: colors,
                colorscale: 'RdYlGn_r',
                showscale: false,
                line: {
                  width: 2,
                  color: 'white'
                }
              },
              textinfo: 'label',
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
