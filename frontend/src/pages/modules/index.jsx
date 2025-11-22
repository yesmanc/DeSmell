import { useOutletContext, useParams } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import styles from './style.module.css'
import Modal from '../../components/Modal'
import OccurrencesList from '../../components/OccurrencesList'

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function Modules() {
    const { data } = useOutletContext()
    const { projectId } = useParams()
    const [showTooltip, setShowTooltip] = useState(false)
    const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 })
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
    const [occurrencesState, setOccurrencesState] = useState({ 
        isOpen: false, 
        type: null, 
        identifier: null, 
        title: '' 
    })
    const [qualityConstants, setQualityConstants] = useState({
        issues_weight: 0.6,
        class_size_weight: 0.25,
        function_size_weight: 0.15,
        issues_factor: 0.01,
        class_size_factor: 0.005,
        function_size_factor: 0.003
    })
    const helpButtonRef = useRef(null)
    
    const handleMouseEnter = () => {
        if (helpButtonRef.current) {
            const rect = helpButtonRef.current.getBoundingClientRect()
            const tooltipWidth = 280
            setTooltipPosition({
                top: rect.top - 60,
                left: rect.left + (rect.width / 2) - (tooltipWidth / 2)
            })
            setShowTooltip(true)
        }
    }
    
    const handleMouseLeave = () => {
        setShowTooltip(false)
    }
    
    // Function to calculate quality score using the same formula as the backend
    const calculateModuleQualityScore = (module) => {
        if (!module || module.num_lines === 0) return 100;
        
        // Calculate metrics
        const issuesDensity = (module.count / module.num_lines) * 100;
        const avgLinesPerClass = module.num_classes > 0 ? module.num_lines / module.num_classes : 0;
        const avgLinesPerFunction = module.num_functions > 0 ? module.num_lines / module.num_functions : 0;
        
        // Calculate partial scores using exponential functions
        const issuesScore = Math.exp(-qualityConstants.issues_factor * issuesDensity);
        const classSizeScore = Math.exp(-qualityConstants.class_size_factor * avgLinesPerClass);
        const functionSizeScore = Math.exp(-qualityConstants.function_size_factor * avgLinesPerFunction);
        
        // Calculate weighted score
        return Math.round((
            issuesScore * qualityConstants.issues_weight +
            classSizeScore * qualityConstants.class_size_weight +
            functionSizeScore * qualityConstants.function_size_weight
        ) * 100);
    };

    // Fetch quality constants when component mounts
    useEffect(() => {
        const fetchQualityConstants = async () => {
            try {
                const response = await fetch(`${VITE_API_URL}/project/${projectId}/quality-constants`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                
                if (!response.ok) {
                    throw new Error(`Failed to fetch quality constants: ${response.status}`);
                }

                const data = await response.json();
                if (data.success && data.quality_constants) {
                    setQualityConstants(data.quality_constants);
                }
            } catch (error) {
                console.error('Error fetching quality constants:', error);
            }
        };

        if (projectId) {
            fetchQualityConstants();
        }
    }, [projectId]);

    const handleModuleClick = (modulePath, fileName) => {
        setOccurrencesState({
            isOpen: true,
            type: 'modules',
            identifier: modulePath,
            title: fileName
        })
    }

    const closeOccurrences = () => {
        setOccurrencesState({
            isOpen: false,
            type: null,
            identifier: null,
            title: ''
        })
    }
    
    const handleSort = (key) => {
        let direction = 'asc'
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc'
        }
        setSortConfig({ key, direction })
    }
    
    const getSortedData = () => {
        if (!data?.treemap || !sortConfig.key) {
            return data?.treemap || []
        }
        
        return [...data.treemap].sort((a, b) => {
            let aValue, bValue
            
            switch (sortConfig.key) {
                case 'fileName':
                    aValue = a.name?.split('/').pop() || ''
                    bValue = b.name?.split('/').pop() || ''
                    break
                case 'codeSmells':
                    aValue = a.count || 0
                    bValue = b.count || 0
                    break
                case 'classes':
                    aValue = a.num_classes || 0
                    bValue = b.num_classes || 0
                    break
                case 'functions':
                    aValue = a.num_functions || 0
                    bValue = b.num_functions || 0
                    break
                case 'lines':
                    aValue = a.num_lines || 0
                    bValue = b.num_lines || 0
                    break
                case 'qualityScore':
                    aValue = calculateModuleQualityScore(a);
                    bValue = calculateModuleQualityScore(b);
                    break
                default:
                    return 0
            }
            
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase()
                bValue = bValue.toLowerCase()
            }
            
            if (aValue < bValue) {
                return sortConfig.direction === 'asc' ? -1 : 1
            }
            if (aValue > bValue) {
                return sortConfig.direction === 'asc' ? 1 : -1
            }
            return 0
        })
    }
    
    if (!data || !data.treemap) {
        return (
            <div className={styles.container}>
                <div className={styles.loading}>
                    <div className={styles.spinner}></div>
                    <p>Loading modules...</p>
                </div>
            </div>
        )
    }

    const totalModules = data.treemap.length
    const totalCodeSmells = data.treemap.reduce((sum, module) => sum + module.count, 0)
    const totalLines = data.treemap.reduce((sum, module) => sum + module.num_lines, 0)
    const totalFunctions = data.treemap.reduce((sum, module) => sum + module.num_functions, 0)
    
    const sortedData = getSortedData()

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div className={styles.headerContent}>
                    <h1 className={styles.title}>Module Analysis</h1>
                    <p className={styles.description}>
                        Detailed breakdown of code structure and quality metrics per module
                    </p>
                </div>
            </div>

            {/* Module Analysis Summary */}
            <div className={styles.analysisGrid}>
                <div className={styles.analysisCard}>
                    <div className={styles.cardHeader}>
                        <h3>Module Distribution</h3>
                        <div className={`${styles.badge} ${styles.badgeInfo}`}>Analysis</div>
                    </div>
                    <div className={styles.cardBody}>
                        <div className={styles.statsGrid}>
                            <div className={styles.statItem}>
                                <div className={styles.statIcon}>
                                    <svg fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 01-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 012 0v1.586l2.293-2.293a1 1 0 111.414 1.414L6.414 15H8a1 1 0 010 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.586l-2.293-2.293a1 1 0 111.414-1.414L15 13.586V12a1 1 0 011-1z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div>
                                    <p className={styles.statValue}>{totalModules}</p>
                                    <p className={styles.statLabel}>Total Modules</p>
                                </div>
                            </div>
                            <div className={styles.statItem}>
                                <div className={styles.statIcon}>
                                    <svg fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div>
                                    <p className={styles.statValue}>{Math.round(totalLines / totalModules).toLocaleString()}</p>
                                    <p className={styles.statLabel}>Avg Lines/Module</p>
                                </div>
                            </div>
                            <div className={styles.statItem}>
                                <div className={styles.statIcon}>
                                    <svg fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div>
                                    <p className={styles.statValue}>{(totalCodeSmells / totalModules).toFixed(1)}</p>
                                    <p className={styles.statLabel}>Avg Issues/Module</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className={styles.analysisCard}>
                    <div className={styles.cardHeader}>
                        <h3>Quality Distribution</h3>
                        <div className={`${styles.badge} ${styles.badgeSuccess}`}>Health</div>
                    </div>
                    <div className={styles.cardBody}>
                        <div className={styles.qualityBars}>
                            {(() => {
                                const qualityRanges = {
                                    excellent: sortedData.filter(m => {
                                        const score = calculateModuleQualityScore(m);
                                        return score >= 80;
                                    }).length,
                                    good: sortedData.filter(m => {
                                        const score = calculateModuleQualityScore(m);
                                        return score >= 60 && score < 80;
                                    }).length,
                                    needsWork: sortedData.filter(m => {
                                        const score = calculateModuleQualityScore(m);
                                        return score < 60;
                                    }).length
                                }
                                return (
                                    <>
                                        <div className={styles.qualityItem}>
                                            <div className={styles.qualityLabel}>
                                                <span className={`${styles.qualityDot} ${styles.excellent}`}></span>
                                                Excellent ({qualityRanges.excellent})
                                            </div>
                                            <div className={styles.qualityBar}>
                                                <div 
                                                    className={`${styles.qualityFill} ${styles.excellent}`}
                                                    style={{ width: `${(qualityRanges.excellent / totalModules) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                        <div className={styles.qualityItem}>
                                            <div className={styles.qualityLabel}>
                                                <span className={`${styles.qualityDot} ${styles.good}`}></span>
                                                Good ({qualityRanges.good})
                                            </div>
                                            <div className={styles.qualityBar}>
                                                <div 
                                                    className={`${styles.qualityFill} ${styles.good}`}
                                                    style={{ width: `${(qualityRanges.good / totalModules) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                        <div className={styles.qualityItem}>
                                            <div className={styles.qualityLabel}>
                                                <span className={`${styles.qualityDot} ${styles.needsWork}`}></span>
                                                Needs Work ({qualityRanges.needsWork})
                                            </div>
                                            <div className={styles.qualityBar}>
                                                <div 
                                                    className={`${styles.qualityFill} ${styles.needsWork}`}
                                                    style={{ width: `${(qualityRanges.needsWork / totalModules) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </>
                                )
                            })()}
                        </div>
                    </div>
                </div>
            </div>

            {/* Data Table */}
            <div className={styles.tableContainer}>
                <div className={styles.tableCard}>
                    <div className={styles.tableWrapper}>
                        <div className={styles.table}>
                        <div className={styles.tableHead}>
                            <div className={styles.tableRow}>
                                <div 
                                    className={`${styles.tableCell} ${styles.tableHeadCell} ${styles.sortable}`}
                                    onClick={() => handleSort('fileName')}
                                >
                                    <span>File Name</span>
                                    <svg 
                                        className={`${styles.sortIcon} ${sortConfig.key === 'fileName' ? styles.sortIconActive : ''}`} 
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                        style={{
                                            transform: sortConfig.key === 'fileName' && sortConfig.direction === 'desc' ? 'rotate(180deg)' : 'none'
                                        }}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div 
                                    className={`${styles.tableCell} ${styles.tableHeadCell} ${styles.sortable}`}
                                    onClick={() => handleSort('codeSmells')}
                                >
                                    <span>Code Smells</span>
                                    <svg 
                                        className={`${styles.sortIcon} ${sortConfig.key === 'codeSmells' ? styles.sortIconActive : ''}`} 
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                        style={{
                                            transform: sortConfig.key === 'codeSmells' && sortConfig.direction === 'desc' ? 'rotate(180deg)' : 'none'
                                        }}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div 
                                    className={`${styles.tableCell} ${styles.tableHeadCell} ${styles.sortable}`}
                                    onClick={() => handleSort('classes')}
                                >
                                    <span>Classes</span>
                                    <svg 
                                        className={`${styles.sortIcon} ${sortConfig.key === 'classes' ? styles.sortIconActive : ''}`} 
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                        style={{
                                            transform: sortConfig.key === 'classes' && sortConfig.direction === 'desc' ? 'rotate(180deg)' : 'none'
                                        }}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div 
                                    className={`${styles.tableCell} ${styles.tableHeadCell} ${styles.sortable}`}
                                    onClick={() => handleSort('functions')}
                                >
                                    <span>Functions</span>
                                    <svg 
                                        className={`${styles.sortIcon} ${sortConfig.key === 'functions' ? styles.sortIconActive : ''}`} 
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                        style={{
                                            transform: sortConfig.key === 'functions' && sortConfig.direction === 'desc' ? 'rotate(180deg)' : 'none'
                                        }}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div 
                                    className={`${styles.tableCell} ${styles.tableHeadCell} ${styles.sortable}`}
                                    onClick={() => handleSort('lines')}
                                >
                                    <span>Lines</span>
                                    <svg 
                                        className={`${styles.sortIcon} ${sortConfig.key === 'lines' ? styles.sortIconActive : ''}`} 
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                        style={{
                                            transform: sortConfig.key === 'lines' && sortConfig.direction === 'desc' ? 'rotate(180deg)' : 'none'
                                        }}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div 
                                    className={`${styles.tableCell} ${styles.tableHeadCell} ${styles.sortable}`}
                                    onClick={() => handleSort('qualityScore')}
                                >
                                    Quality Score
                                    <svg 
                                        className={`${styles.sortIcon} ${sortConfig.key === 'qualityScore' ? styles.sortIconActive : ''}`} 
                                        fill="none" 
                                        stroke="currentColor" 
                                        viewBox="0 0 24 24"
                                        style={{
                                            transform: sortConfig.key === 'qualityScore' && sortConfig.direction === 'desc' ? 'rotate(180deg)' : 'none'
                                        }}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                    <div className={styles.helpContainer}>
                                        <div 
                                            className={styles.helpButton}
                                            ref={helpButtonRef}
                                            onMouseEnter={handleMouseEnter}
                                            onMouseLeave={handleMouseLeave}
                                        >
                                            <svg fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        {showTooltip && (
                                            <div 
                                                className={styles.helpTooltip}
                                                style={{
                                                    top: tooltipPosition.top,
                                                    left: tooltipPosition.left,
                                                    opacity: 1,
                                                    visibility: 'visible'
                                                }}
                                            >
                                                <div className={styles.tooltipContent}>
                                                    <strong>Quality Score Formula:</strong><br/>
                                                    <span className={styles.mathFormula}>
                                                        Quality Score = (
                                                        {qualityConstants.issues_weight} · e<sup>-{qualityConstants.issues_factor} · IssuesDensity</sup> + 
                                                        {qualityConstants.class_size_weight} · e<sup>-{qualityConstants.class_size_factor} · AvgLinesPerClass</sup> + 
                                                        {qualityConstants.function_size_weight} · e<sup>-{qualityConstants.function_size_factor} · AvgLinesPerFunction</sup>
                                                        ) · 100
                                                    </span>
                                                    <p className={styles.tooltipNote}>
                                                        These constants can be customized in the Quality Settings page.
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className={styles.tableBody}>
                            {sortedData.map((module, index) => {
                                const { name, count, num_classes, num_functions, num_lines } = module
                                const nameModule = name.split('/')
                                const fileName = nameModule[nameModule.length - 1]
                                
                                // Calculate quality score using project constants
                                const qualityScore = calculateModuleQualityScore(module)
                                
                                return (
                                    <div 
                                        key={name} 
                                        className={`${styles.tableRow} ${styles.dataRow} ${count > 0 ? styles.clickableRow : styles.disabledRow}`}
                                        onClick={count > 0 ? () => handleModuleClick(name, fileName) : undefined}
                                    >
                                        <div className={styles.tableCell}>
                                            <div className={styles.fileInfo}>
                                                {/* <div className={styles.fileIcon}>
                                                    <svg fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                                    </svg>
                                                </div> */}
                                                <div className={styles.fileDetails}>
                                                    <p className={styles.fileName}>{fileName}</p>
                                                    <p className={styles.filePath}>{name}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className={styles.tableCell}>
                                            <span className={`${styles.badge} ${count > 10 ? styles.badgeError : count > 5 ? styles.badgeWarning : styles.badgeSuccess}`}>
                                                {count}
                                            </span>
                                        </div>
                                        <div className={styles.tableCell}>
                                            <span className={styles.metric}>{num_classes}</span>
                                        </div>
                                        <div className={styles.tableCell}>
                                            <span className={styles.metric}>{num_functions}</span>
                                        </div>
                                        <div className={styles.tableCell}>
                                            <span className={styles.metric}>{num_lines.toLocaleString()}</span>
                                        </div>
                                        <div className={styles.tableCell}>
                                            <div className={styles.qualityScore}>
                                                <div className={`${styles.qualityBadge} ${qualityScore >= 80 ? styles.qualityGood : qualityScore >= 60 ? styles.qualityMedium : styles.qualityPoor}`}>
                                                    {qualityScore}%
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                    </div>
                </div>
            </div>

            {/* Occurrences Modal */}
            <Modal 
                isOpen={occurrencesState.isOpen} 
                onClose={closeOccurrences} 
                title={`Occurrences in: ${occurrencesState.title}`}
            >
                <OccurrencesList 
                    type={occurrencesState.type}
                    identifier={occurrencesState.identifier}
                    title={occurrencesState.title}
                />
            </Modal>
        </div>
    )
}
