import React, { useState, useEffect } from 'react'
import Plot from 'react-plotly.js'
import styles from './style.module.css'

export default function Treemap({ 
  data, 
  className = '', 
  showColorbar = true,
  minRatio = 0,       // Minimum ratio for color scale (good)
  maxRatio = 0.1,     // Maximum ratio for color scale (bad)
  minAbsoluteSmells = 0,  // Minimum absolute smells count (good)
  maxAbsoluteSmells = 20, // Maximum absolute smells count (bad)
  useAbsoluteCount: propUseAbsoluteCount, // Allow controlling from parent component
  onToggleMetric, // Callback for when the toggle changes
  colorScale = [
    [0, 'rgb(0, 107, 164)'],     // Blue for good (low code smell density)
    [0.5, 'rgb(255, 255, 191)'], // Light yellow/beige for medium code smell density
    [1, 'rgb(214, 96, 77)']      // Orange-red for bad (high code smell density) 
  ]
}) {
  // Reference to the plot component
  const plotRef = React.useRef(null);
  
  // Create local state for toggle switch if not provided via props
  const [localUseAbsoluteCount, setLocalUseAbsoluteCount] = useState(false);
  
  // Determine which value to use (prop or local state)
  const useAbsoluteCount = propUseAbsoluteCount !== undefined 
    ? propUseAbsoluteCount 
    : localUseAbsoluteCount;
    
  // Effect to trigger resize when visualization mode changes
  useEffect(() => {
    // Small delay to allow the DOM to update
    const timer = setTimeout(() => {
      if (plotRef.current && plotRef.current.resizeHandler) {
        plotRef.current.resizeHandler();
      }
    }, 100);
    
    return () => clearTimeout(timer);
  }, [useAbsoluteCount]);

  // Handler for toggle switch
  const handleToggleChange = () => {
    const newValue = !localUseAbsoluteCount;
    setLocalUseAbsoluteCount(newValue);
    
    // If parent component provided callback, invoke it
    if (onToggleMetric) {
      onToggleMetric(newValue);
    }
    
    // Force a resize after state update to fix cropping issues
    setTimeout(() => {
      if (plotRef.current && plotRef.current.resizeHandler) {
        plotRef.current.resizeHandler();
      }
    }, 100);
  };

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
  const labels = ['All modules of the project', ...data.map(item => {
    const fileName = item.name ? item.name.split('/').pop() : 'Unknown'
    const codeSmells = item.count || 0
    const lines = item.num_lines || 0
    return `${fileName}<br>${codeSmells} smells<br>${lines} lines`
  })]
  
  // Parents array - all items are children of the root
  const parents = ['', ...data.map(() => 'root')]
  
  // Values determine the size of each rectangle (based on lines of code)
  // Root value is sum of all children for proper display
  const totalLines = data.reduce((sum, item) => sum + (item.num_lines || 1), 0)
  const values = [totalLines, ...data.map(item => item.num_lines || 1)]
  
  // IDs for each treemap item
  const ids = ['root', ...data.map((item, index) => item.name || `item-${index}`)]
  
  // Create detailed hover text
  const hoverText = [
    '<b>All modules of the project</b><br>Click on any module to view details',
    ...data.map(item => {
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
  ]

  // Choose between density or absolute count based on useAbsoluteCount prop
  let colorValues, minValue, maxValue, colorBarTitle, tickLabels;
  
  if (useAbsoluteCount) {
    // Use absolute number of code smells for coloring
    colorValues = [0, ...data.map(item => item.count || 0)];
    minValue = minAbsoluteSmells;
    maxValue = maxAbsoluteSmells;
    colorBarTitle = 'Code Smells (Count)';
    tickLabels = [
      `Good (${minAbsoluteSmells})`, 
      `Medium (${Math.floor((maxAbsoluteSmells + minAbsoluteSmells) / 2)})`, 
      `Bad (${maxAbsoluteSmells}+)`
    ];
  } else {
    // Use code smell density (ratio) for coloring
    colorValues = [0, ...data.map(item => {
      const codeSmells = item.count || 0;
      const lines = item.num_lines || 1; // Avoid division by zero
      return codeSmells / lines;
    })];
    minValue = minRatio;
    maxValue = maxRatio;
    colorBarTitle = 'Code Smell Density';
    tickLabels = [
      `Good (${(minRatio * 100).toFixed(0)}%)`, 
      `Medium (${(maxRatio/2 * 100).toFixed(1)}%)`, 
      `Bad (${(maxRatio * 100).toFixed(0)}%+)`
    ];
  }
  
  // Clamp values to the fixed range for color mapping
  const clampedValues = colorValues.map(value => 
    Math.min(Math.max(value, minValue), maxValue)
  )

  const treemapConfig = {
    type: 'treemap',
    labels: labels,
    parents: parents,
    values: values,
    ids: ids,
    text: hoverText,
    hoverinfo: 'text',
    marker: {
      colors: clampedValues,
      colorscale: colorScale,
      showscale: showColorbar,
      cmin: minValue,
      cmax: maxValue,
      colorbar: showColorbar ? {
        title: colorBarTitle,
        tickvals: [minValue, (maxValue + minValue)/2, maxValue],
        ticktext: tickLabels,
        thickness: 15,
      } : undefined,
      line: {
        width: 4,
        color: 'white'
      },
      pad: {
        t: 4,
        l: 4,
        r: 4,
        b: 4
      }
    },
    textinfo: 'label',
    textfont: {
      size: 14,
      family: 'Inter, sans-serif',
    },
    pathbar: {
      visible: false
    },
    branchvalues: 'total',
    tiling: {
      pad: 4
    }
  }

  return (
    <div className={`${styles.treemapContainer} ${className}`}>
      {propUseAbsoluteCount === undefined && (
        <div className={styles.treemapControls}>
          <label className={styles.toggleSwitch}>
            <span>Color by: {useAbsoluteCount ? 'Total Code Smells' : 'Code Smell Density'}</span>
            <div className={styles.toggleContainer}>
              <input 
                type="checkbox" 
                checked={useAbsoluteCount}
                onChange={handleToggleChange}
              />
              <span className={styles.slider}></span>
            </div>
          </label>
        </div>
      )}
      
      <Plot
        key={`treemap-${useAbsoluteCount ? 'absolute' : 'density'}`}
        ref={plotRef}
        data={[treemapConfig]}
        layout={{
          margin: { t: 0, l: 0, r: 0, b: 0 },
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          autosize: true,
          width: null,  // Let it fill container
          height: null  // Let it fill container
        }}
        config={{
          displayModeBar: false,
          responsive: true
        }}
        style={{
          width: '100%',
          height: propUseAbsoluteCount === undefined ? 'calc(100% - 45px)' : '100%', // Account for controls only if they exist
          backgroundColor: 'transparent'
        }}
        useResizeHandler={true}
      />
    </div>
  )
}
