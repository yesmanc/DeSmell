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
  
  // Track window width for responsive legend positioning
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  
  // Determine which value to use (prop or local state)
  const useAbsoluteCount = propUseAbsoluteCount !== undefined 
    ? propUseAbsoluteCount 
    : localUseAbsoluteCount;
    
  // Effect to handle window resize for responsive legend
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      
      // Trigger resize after state update
      setTimeout(() => {
        if (plotRef.current && plotRef.current.resizeHandler) {
          plotRef.current.resizeHandler();
        }
      }, 100);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  // Function to categorize modules by size (lines of code)
  const categorizeBySize = (lines) => {
    if (lines <= 100) return { name: 'Small', label: 'Small (≤100 lines)', order: 1 }
    if (lines <= 300) return { name: 'Medium', label: 'Medium (101-300 lines)', order: 2 }
    if (lines <= 600) return { name: 'Large', label: 'Large (301-600 lines)', order: 3 }
    return { name: 'Very Large', label: 'Very Large (>600 lines)', order: 4 }
  }

  // Group modules by size category
  const groupedModules = data.reduce((acc, module) => {
    const lines = module.num_lines || 0
    const category = categorizeBySize(lines)
    if (!acc[category.name]) {
      acc[category.name] = {
        label: category.label,
        order: category.order,
        modules: []
      }
    }
    acc[category.name].modules.push(module)
    return acc
  }, {})

  // Sort categories by order
  const sortedCategories = Object.entries(groupedModules).sort(([, a], [, b]) => a.order - b.order)

  // Create hierarchical data structure
  const labels = ['All modules']
  const parents = ['']
  const values = []
  const ids = ['root']
  const hoverText = ['<b>All modules of the project</b><br>Click on any module to view details']
  const colorValuesTemp = [0]

  // Calculate total lines for root
  const totalLines = data.reduce((sum, item) => sum + (item.num_lines || 1), 0)
  values.push(totalLines)

  // Add category groups
  sortedCategories.forEach(([categoryName, categoryData]) => {
    const categoryId = `group-${categoryName}`
    const categoryLines = categoryData.modules.reduce((sum, m) => sum + (m.num_lines || 1), 0)
    const categorySmells = categoryData.modules.reduce((sum, m) => sum + (m.count || 0), 0)
    
    labels.push(`${categoryData.label}<br>${categoryData.modules.length} modules`)
    parents.push('root')
    values.push(categoryLines)
    ids.push(categoryId)
    hoverText.push(
      `<b>${categoryData.label}</b><br>` +
      `Modules: ${categoryData.modules.length}<br>` +
      `Total Lines: ${categoryLines.toLocaleString()}<br>` +
      `Total Smells: ${categorySmells}`
    )
    colorValuesTemp.push(0) // Categories don't have color (will be white/neutral)

    // Add modules within this category
    categoryData.modules.forEach((item, index) => {
      const fileName = item.name ? item.name.split('/').pop() : 'Unknown'
      const fullPath = item.name || 'Unknown path'
      const codeSmells = item.count || 0
      const lines = item.num_lines || 0
      const functions = item.num_functions || 0
      const classes = item.num_classes || 0
      const density = lines > 0 ? (codeSmells / lines * 100).toFixed(2) : '0.00'

      labels.push(`${fileName}<br>${codeSmells} smells<br>${lines} lines`)
      parents.push(categoryId)
      values.push(lines || 1)
      ids.push(item.name || `item-${categoryName}-${index}`)
      hoverText.push(
        `<b>${fileName}</b><br>` +
        `Path: ${fullPath}<br>` +
        `Code Smells: ${codeSmells}<br>` +
        `Lines: ${lines}<br>` +
        `Functions: ${functions}<br>` +
        `Classes: ${classes}<br>` +
        `Smell Density: ${density}%`
      )
      
      // Calculate color value for module
      const codeSmellsValue = codeSmells || 0
      const linesValue = lines || 1
      const densityValue = codeSmellsValue / linesValue
      colorValuesTemp.push(densityValue)
    })
  })

  // Choose between density or absolute count based on useAbsoluteCount prop
  let colorValues, minValue, maxValue, colorBarTitle, tickLabels;
  
  if (useAbsoluteCount) {
    // Use absolute number of code smells for coloring
    // Recalculate color values based on absolute counts
    colorValues = colorValuesTemp.map((_, idx) => {
      const id = ids[idx]
      if (id === 'root' || id.startsWith('group-')) {
        return 0 // Root and groups have neutral color
      }
      // Find the module in the original data
      const module = data.find(m => m.name === id)
      return module ? (module.count || 0) : 0
    })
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
    // colorValuesTemp already contains density values for modules
    colorValues = colorValuesTemp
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
        thickness: isMobile ? 12 : 15,
        orientation: isMobile ? 'h' : 'v',
        x: isMobile ? 0.5 : 1.02,
        xanchor: isMobile ? 'center' : 'left',
        y: isMobile ? -0.15 : 0.5,
        yanchor: isMobile ? 'top' : 'middle',
        len: isMobile ? 0.75 : 1,
        lenmode: 'fraction',
      } : undefined,
      line: {
        width: 2,
        color: 'white'
      },
      pad: {
        t: 40,
        l: 3,
        r: 3,
        b: 3
      }
    },
    textinfo: 'label',
    textposition: 'top center',
    textfont: {
      size: 16,
      family: 'Inter, sans-serif'
    },
    pathbar: {
      visible: false
    },
    branchvalues: 'total',
    tiling: {
      pad: 3
    }
  }

  return (
    <div className={`${styles.treemapContainer} ${className}`}>
      {propUseAbsoluteCount === undefined && (
        <div className={styles.treemapControls}>
          <label className={styles.toggleSwitch}>
            <span className={styles.toggleLabel}>
              Color by: <span className={styles.toggleValue}>{useAbsoluteCount ? 'Total Code Smells' : 'Code Smell Density'}</span>
            </span>
            <div className={styles.toggleContainer}>
              <input 
                type="checkbox" 
                checked={useAbsoluteCount}
                onChange={handleToggleChange}
                aria-label="Toggle between total code smells and code smell density"
              />
              <span className={styles.slider}></span>
            </div>
          </label>
        </div>
      )}
      
      <Plot
        key={`treemap-${useAbsoluteCount ? 'absolute' : 'density'}-${isMobile ? 'mobile' : 'desktop'}`}
        ref={plotRef}
        data={[treemapConfig]}
        layout={{
          margin: { 
            t: 0, 
            l: 0, 
            r: 0, 
            b: isMobile && showColorbar ? 80 : 0 
          },
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          autosize: true,
          width: null,  // Let it fill container
          height: null  // Let it fill container
        }}
        config={{
          displayModeBar: false,
          responsive: true,
          doubleClick: 'reset',
          scrollZoom: false,
          displaylogo: false,
          modeBarButtonsToRemove: ['pan2d', 'select2d', 'lasso2d', 'resetScale2d', 'toggleSpikelines']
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
