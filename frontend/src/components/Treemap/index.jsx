import Plot from 'react-plotly.js'
import styles from './style.module.css'

export default function Treemap({ 
  data, 
  className = '', 
  showColorbar = true,
  colorScale = [
    [0, 'rgb(12, 123, 220)'], // Blue for good (low code smell density)
    [1, 'rgb(255, 194, 10)']  // Yellow for bad (high code smell density)
  ]
}) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className={`${styles.treemapContainer} ${className}`}>
        <div className={styles.emptyState}>
          <p>No data available for treemap visualization</p>
        </div>
      </div>
    )
  }

  // Create labels for treemap rectangles
  const labels = data.map(item => {
    const fileName = item.name ? item.name.split('/').pop() : 'Unknown'
    const codeSmells = item.count || 0
    const lines = item.num_lines || 0
    return `${fileName}<br>${codeSmells} smells<br>${lines} lines`
  })
  
  // Parents array for flat structure (no hierarchy)
  const parents = data.map(() => '')
  
  // Values determine the size of each rectangle (based on lines of code)
  const values = data.map(item => item.num_lines || 1)
  
  // IDs for each treemap item
  const ids = data.map((item, index) => item.name || `item-${index}`)
  
  // Create detailed hover text
  const hoverText = data.map(item => {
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

  // Calculate code smell density ratios for coloring
  const codeSmellRatios = data.map(item => {
    const codeSmells = item.count || 0
    const lines = item.num_lines || 1 // Avoid division by zero
    return codeSmells / lines
  })

  const maxRatio = Math.max(...codeSmellRatios)
  const minRatio = Math.min(...codeSmellRatios)

  const treemapConfig = {
    type: 'treemap',
    labels: labels,
    parents: parents,
    values: values,
    ids: ids,
    text: hoverText,
    hoverinfo: 'text',
    marker: {
      colors: codeSmellRatios,
      colorscale: colorScale,
      showscale: showColorbar,
      colorbar: showColorbar ? {
        title: 'Code Smell Density',
        tickvals: [minRatio, maxRatio],
        ticktext: ['Good', 'Bad'],
        thickness: 15,
      } : undefined,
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
    },
    root: {
      color: 'transparent'
    }
  }

  return (
    <div className={`${styles.treemapContainer} ${className}`}>
      <Plot
        data={[treemapConfig]}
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
          height: '100%',
          backgroundColor: 'transparent'
        }}
        useResizeHandler={true}
      />
    </div>
  )
}
