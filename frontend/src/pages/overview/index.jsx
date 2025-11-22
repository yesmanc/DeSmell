import { useState, useEffect } from 'react'
import styles from './style.module.css'
import { useOutletContext } from 'react-router-dom'
import Treemap from '../../components/Treemap'
import Modal from '../../components/Modal'
import ModalList from '../../components/ModalList'
import OccurrencesList from '../../components/OccurrencesList'

export default function Overview() {
  const { data, project } = useOutletContext()
  const [isExpanded, setIsExpanded] = useState(false)
  const [useAbsoluteCount, setUseAbsoluteCount] = useState(false)
  const [modalState, setModalState] = useState({ isOpen: false, type: null, title: '', data: [] })
  const [occurrencesState, setOccurrencesState] = useState({ 
    isOpen: false, 
    type: null, 
    identifier: null, 
    title: '' 
  })

  // When a modal opens/closes, nudge Plotly to resize
  const modalAnyOpen = modalState.isOpen || occurrencesState.isOpen
  useEffect(() => {
    const t = setTimeout(() => {
      window.dispatchEvent(new Event('resize'))
    }, 50)
    return () => clearTimeout(t)
  }, [modalAnyOpen])

  // Calculate summary metrics
  const totalCodeSmells = data["code_smells"]?.reduce((sum, item) => sum + item.count, 0) || 0
  const totalLines = data["raw"]?.[0] || 0
  const totalClasses = data["raw"]?.[1] || 0
  const totalFunctions = data["raw"]?.[2] || 0

  // Calculate quality metrics
  const calculateQualityScore = () => {
    if (totalLines === 0) return 1;
    
    const issuesDensity = (totalCodeSmells / totalLines) * 100;

    const avgLinesPerClass = totalClasses > 0 ? totalLines / totalClasses : 0;

    const avgLinesPerFunction = totalFunctions > 0 ? totalLines / totalFunctions : 0;


    const issuesScore = Math.exp(-0.01 * issuesDensity); 
    const classSizeScore = Math.exp(-0.005 * avgLinesPerClass);
    const functionSizeScore = Math.exp(-0.003 * avgLinesPerFunction); 
    
    return (
      issuesScore * 0.6 +
      classSizeScore * 0.25 +
      functionSizeScore * 0.15
    );
  };

  // Use backend quality metrics if available, otherwise calculate locally
  const qualityMetrics = data["quality_metrics"] || {};
  const qualityScore = qualityMetrics.quality_score !== undefined 
    ? qualityMetrics.quality_score 
    : Math.round(calculateQualityScore() * 100);
  
  const avgLinesPerFunction = qualityMetrics.avg_lines_per_function !== undefined 
    ? qualityMetrics.avg_lines_per_function 
    : (totalFunctions > 0 ? (totalLines / totalFunctions).toFixed(0) : 0);
  
  const avgLinesPerClass = qualityMetrics.avg_lines_per_class !== undefined 
    ? qualityMetrics.avg_lines_per_class 
    : (totalClasses > 0 ? (totalLines / totalClasses).toFixed(0) : 0);
  
  const duplicatedCodePercentage = data['duplication_summary'].percentage || 0;

  // Get quality thresholds from backend data
  const qualityThresholds = data["quality_thresholds"] || {
    quality_score: { good: 75, medium: 50 },
    duplicated_code: { good: 5, medium: 15 },
    avg_lines_per_function: { good: 20, medium: 40 },
    avg_lines_per_class: { good: 100, medium: 200 },
    treemap_density: { good: 0.02, medium: 0.05 },
    treemap_total_smells: { good: 5, medium: 15 }
  };

  // Helper function to get quality class based on thresholds
  const getQualityClass = (value, thresholds, isReverse = false) => {
    if (isReverse) {
      // For quality score: higher is better
      return value > thresholds.good ? 'qualityGood' : 
             value > thresholds.medium ? 'qualityMedium' : 
             'qualityPoor';
    } else {
      // For other metrics: lower is better
      return value < thresholds.good ? 'qualityGood' : 
             value < thresholds.medium ? 'qualityMedium' : 
             'qualityPoor';
    }
  };

  // Modal handlers
  const openModal = (type, title, modalData) => {
    setModalState({ isOpen: true, type, title, data: modalData })
  }

  const closeModal = () => {
    setModalState({ isOpen: false, type: null, title: '', data: [] })
  }

  const handleCodeSmellsClick = () => {
    openModal('codeSmells', 'All Code Smells - Click to view occurrences', data["code_smells"] || [])
  }

  const handleModulesClick = () => {
    openModal('modules', 'All Problematic Modules - Click to view occurrences', data["modules"] || [])
  }

  const handleDuplicatedFilesClick = () => {
    console.log('Duplication card clicked, using existing data...')
    const existingDuplications = data["duplications"] || []
    console.log('Opening modal with duplications:', existingDuplications.length)
    openModal('duplications', 'All Code Duplications - Click to view code comparison', existingDuplications)
  }

  // Extract duplication data
  const duplicationSummary = data["duplication_summary"] || {}
  const mostDuplicatedFiles = data["most_duplicated_files"] || []
  const duplicationsData = data["duplications"] || []

  // Occurrences handlers
  const handleItemClick = (identifier, title) => {
    closeModal()
    setOccurrencesState({
      isOpen: true,
      type: modalState.type,
      identifier,
      title
    })
  }

  const handleBackToList = () => {
    // Go back from occurrences to modal list
    setOccurrencesState({
      isOpen: false,
      type: null,
      identifier: null,
      title: ''
    })
    // Reopen the modal with the same data
    setModalState(prev => ({ ...prev, isOpen: true }))
  }

  const closeOccurrences = () => {
    setOccurrencesState({
      isOpen: false,
      type: null,
      identifier: null,
      title: ''
    })
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>{project['project-name']} - Overview</h1>
        <p className={styles.description}>
          Comprehensive analysis of code quality, structure, and metrics
        </p>
      </div>

      {/* Summary Cards */}
      <div className={styles.summaryGrid}>
        <div 
          className={`${styles.summaryCard} ${styles[getQualityClass(qualityScore, qualityThresholds.quality_score, true)]}`}
        >
          <div className={styles.cardIcon}>
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className={styles.cardContent}>
            <p className={styles.cardValue}>{qualityScore}%</p>
            <p className={styles.cardLabel}>
              Quality Score
              <span className={styles.tooltip}>
                <svg className={styles.tooltipIcon} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                <span className={styles.tooltipText}>Overall code quality based on issues, class size, and function complexity</span>
              </span>
            </p>
          </div>
        </div>

        <div 
          className={`${styles.summaryCard} ${styles[getQualityClass(duplicatedCodePercentage, qualityThresholds.duplicated_code)]}`}
        >
          <div className={styles.cardIcon}>
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className={styles.cardContent}>
            <p className={styles.cardValue}>{duplicatedCodePercentage}%</p>
            <p className={styles.cardLabel}>
              Duplicated Code
              <span className={styles.tooltip}>
                <svg className={styles.tooltipIcon} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                <span className={styles.tooltipText}>Percentage of code lines that are part of duplicated blocks</span>
              </span>
            </p>
          </div>
        </div>

        <div 
          className={`${styles.summaryCard} ${styles[getQualityClass(avgLinesPerFunction, qualityThresholds.avg_lines_per_function)]}`}
        >
          <div className={styles.cardIcon}>
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className={styles.cardContent}>
            <p className={styles.cardValue}>{avgLinesPerFunction}</p>
            <p className={styles.cardLabel}>
              Avg Lines/Function
              <span className={styles.tooltip}>
                <svg className={styles.tooltipIcon} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                <span className={styles.tooltipText}>Average number of lines per function - shorter is better</span>
              </span>
            </p>
          </div>
        </div>

        <div 
          className={`${styles.summaryCard} ${styles[getQualityClass(avgLinesPerClass, qualityThresholds.avg_lines_per_class)]}`}
        >
          <div className={styles.cardIcon}>
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className={styles.cardContent}>
            <p className={styles.cardValue}>{avgLinesPerClass}</p>
            <p className={styles.cardLabel}>
              Avg Lines/Class
              <span className={styles.tooltip}>
                <svg className={styles.tooltipIcon} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                <span className={styles.tooltipText}>Average number of lines per class - smaller classes are easier to maintain</span>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className={styles.contentGrid}>
        {/* Code Smells Card */}
        <div className={`${styles.card} ${styles.clickableCard}`} onClick={handleCodeSmellsClick}>
          <div className={styles.cardHeader}>
            <h3>Most Recurrent Code Smells</h3>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.listContainer}>
              {data["code_smells"]?.slice(0, 5).map((value, index) => {
                const { name, count } = value
                return (
                  <div key={name} className={styles.listItem}>
                    <div className={styles.listRank}>{index + 1}</div>
                    <div className={styles.listContent}>
                      <p className={styles.listTitleCapitalized}>{name.replaceAll('-', ' ')}</p>
                    </div>
                    <div className={`${styles.listBadge} ${count > 10 ? styles.badgeHigh : count > 5 ? styles.badgeMedium : styles.badgeLow}`}>
                      {count}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Problematic Modules Card */}
        <div className={`${styles.card} ${styles.clickableCard}`} onClick={handleModulesClick}>
          <div className={styles.cardHeader}>
            <h3>Most Problematic Modules</h3>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.listContainer}>
              {data["modules"]?.slice(0, 5).map((value, index) => {
                const { module, count } = value
                const fileName = module.split('/').pop()
                return (
                  <div key={module} className={styles.listItem}>
                    <div className={styles.listRank}>{index + 1}</div>
                    <div className={styles.listContent}>
                      <p className={styles.listTitle}>{fileName}</p>
                      <p className={styles.listSubtitle}>{module}</p>
                    </div>
                    <div className={`${styles.listBadge} ${count > 15 ? styles.badgeHigh : count > 8 ? styles.badgeMedium : styles.badgeLow}`}>
                      {count}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Project Totals Card */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3>Project Totals</h3>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.statsGrid}>
              <div className={styles.statItem}>
                <div className={styles.statIcon}>
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className={styles.statValue}>{totalLines.toLocaleString()}</p>
                  <p className={styles.statLabel}>Total Lines</p>
                </div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statIcon}>
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className={styles.statValue}>{totalCodeSmells}</p>
                  <p className={styles.statLabel}>Total Issues</p>
                </div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statIcon}>
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className={styles.statValue}>{totalFunctions}</p>
                  <p className={styles.statLabel}>Total Functions</p>
                </div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statIcon}>
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className={styles.statValue}>{totalClasses}</p>
                  <p className={styles.statLabel}>Total Classes</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Code Duplication Card */}
        <div className={`${styles.card} ${styles.clickableCard}`} 
             onClick={handleDuplicatedFilesClick}>
          <div className={styles.cardHeader}>
            <h3>Code Duplication Analysis</h3>

          </div>
          <div className={styles.cardBody}>
            {duplicationsData.length > 0 ? (
              <div className={styles.listContainer}>
                <div className={styles.duplicationStats}>
                  <div className={styles.statRow}>
                    <span>Total Duplications:</span>
                    <span>{duplicationsData.length}</span>
                  </div>
                  <div className={styles.statRow}>
                    <span>Files Affected:</span>
                    <span>{data['duplication_summary']['files_affected'] || 0}</span>
                  </div>
                  {data['duplication_summary'].percentage !== undefined && (
                    <div className={styles.statRow}>
                      <span>Code Duplicated:</span>
                      <span>{data['duplication_summary'].percentage}%</span>
                    </div>
                  )}
                </div>
                <div className={styles.clickHint}>
                  <p>Click to view all duplications</p>
                </div>
              </div>
            ) : mostDuplicatedFiles.length > 0 ? (
              <div className={styles.listContainer}>
                {mostDuplicatedFiles.slice(0, 5).map((file, index) => {
                  const fileName = file.file_name.split('/').pop()
                  const duplicatedLines = file.total_duplicated_lines || 0
                  const duplicateCount = file.duplication_count || 0
                  return (
                    <div key={file.file_name} className={styles.listItem}>
                      <div className={styles.listRank}>{index + 1}</div>
                      <div className={styles.listContent}>
                        <p className={styles.listTitle}>{fileName}</p>
                        <p className={styles.listSubtitle}>{duplicatedLines} duplicated lines</p>
                      </div>
                      <div className={`${styles.listBadge} ${duplicateCount > 5 ? styles.badgeHigh : duplicateCount > 2 ? styles.badgeMedium : styles.badgeLow}`}>
                        {duplicateCount}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className={styles.emptyState}>
                {duplicationSummary.total_files !== undefined ? (
                  <div className={styles.duplicationStats}>
                    <div className={styles.statRow}>
                      <span>Files Analyzed:</span>
                      <span>{duplicationSummary.total_files || 0}</span>
                    </div>
                    <div className={styles.statRow}>
                      <span>Duplicated Files:</span>
                      <span>{duplicationSummary.duplicated_files || 0}</span>
                    </div>
                    <div className={styles.statRow}>
                      <span>Total Duplicates:</span>
                      <span>{duplicationSummary.total_duplicates || 0}</span>
                    </div>
                    {duplicationSummary.total_duplicates === 0 && (
                      <div className={styles.successMessage}>
                        <svg fill="currentColor" viewBox="0 0 20 20" className={styles.successIcon}>
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        No duplicated code found!
                      </div>
                    )}
                  </div>
                ) : (
                  <p>Duplication analysis not available</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Treemap Section */}
      <div className={styles.treemapSection}>
        <div className={`${styles.card} ${styles.treemapCard} ${isExpanded ? styles.expanded : ''}`}>
          <div className={styles.cardHeader}>
            <h3>Code Structure Visualization</h3>
            <div className={styles.headerActions}>
              <label className={styles.toggleSwitch}>
                <span>Color by: {useAbsoluteCount ? 'Total Code Smells' : 'Code Smell Density'}</span>
                <div className={styles.toggleContainer}>
                  <input 
                    type="checkbox" 
                    checked={useAbsoluteCount}
                    onChange={() => setUseAbsoluteCount(!useAbsoluteCount)}
                  />
                  <span className={styles.slider}></span>
                </div>
              </label>
              <button 
                className={styles.expandButton}
                onClick={() => setIsExpanded(!isExpanded)}
                aria-label={isExpanded ? "Collapse treemap" : "Expand treemap"}
              >
              {isExpanded ? (
                <svg fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 01-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 012 0v1.586l2.293-2.293a1 1 0 111.414 1.414L6.414 15H8a1 1 0 010 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.586l-2.293-2.293a1 1 0 111.414-1.414L15 13.586V12a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
              )}
              </button>
            </div>
          </div>
          <div className={styles.cardBody}>
            <Treemap 
              key={`${modalAnyOpen ? 'modal-open' : 'modal-closed'}-${isExpanded ? 'expanded' : 'collapsed'}`}
              className={styles.treemapFixed}
              data={data["treemap"]} 
              showColorbar={true}
              minRatio={0}
              maxRatio={qualityThresholds.treemap_density?.medium || 0.05}
              minAbsoluteSmells={0}
              maxAbsoluteSmells={qualityThresholds.treemap_total_smells?.medium || 15}
              useAbsoluteCount={useAbsoluteCount}
            />
          </div>
        </div>
      </div>

      {/* Modal */}
      <Modal 
        isOpen={modalState.isOpen} 
        onClose={closeModal} 
        title={modalState.title}
      >
        <ModalList 
          items={modalState.data} 
          type={modalState.type} 
          onItemClick={handleItemClick}
        />
      </Modal>

      {/* Occurrences Modal */}
      <Modal 
        isOpen={occurrencesState.isOpen} 
        onClose={closeOccurrences} 
        title={`Occurrences: ${occurrencesState.title}`}
        size={occurrencesState.type === 'duplications' ? 'large' : 'default'}
      >
        <OccurrencesList 
          type={occurrencesState.type}
          identifier={occurrencesState.identifier}
          title={occurrencesState.title}
          duplicationsData={modalState.type === 'duplications' ? modalState.data : null}
          onBackToList={occurrencesState.type === 'duplications' ? handleBackToList : null}
        />
      </Modal>
    </div>
  );
}
