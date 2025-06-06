import { useOutletContext } from 'react-router-dom'
import styles from './style.module.css'

export default function Modules() {
    const { data } = useOutletContext()
    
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

            {/* Summary Cards */}
            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div className={styles.cardIcon}>
                        <svg fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 01-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 012 0v1.586l2.293-2.293a1 1 0 111.414 1.414L6.414 15H8a1 1 0 010 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.586l-2.293-2.293a1 1 0 111.414-1.414L15 13.586V12a1 1 0 011-1z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <div className={styles.cardContent}>
                        <p className={styles.cardValue}>{totalModules}</p>
                        <p className={styles.cardLabel}>Total Modules</p>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={`${styles.cardIcon} ${styles.warningIcon}`}>
                        <svg fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <div className={styles.cardContent}>
                        <p className={styles.cardValue}>{totalCodeSmells}</p>
                        <p className={styles.cardLabel}>Code Smells</p>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={`${styles.cardIcon} ${styles.infoIcon}`}>
                        <svg fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <div className={styles.cardContent}>
                        <p className={styles.cardValue}>{totalFunctions}</p>
                        <p className={styles.cardLabel}>Functions</p>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={`${styles.cardIcon} ${styles.successIcon}`}>
                        <svg fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <div className={styles.cardContent}>
                        <p className={styles.cardValue}>{totalLines.toLocaleString()}</p>
                        <p className={styles.cardLabel}>Lines of Code</p>
                    </div>
                </div>
            </div>

            {/* Data Table */}
            <div className={styles.tableContainer}>
                <div className={styles.tableCard}>
                    <div className={styles.tableHeader}>
                        <h2 className={styles.tableTitle}>Module Details</h2>
                        <div className={styles.tableActions}>
                            <button className={styles.filterButton}>
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.414A1 1 0 013 6.707V4z" />
                                </svg>
                                Filter
                            </button>
                        </div>
                    </div>

                    <div className={styles.table}>
                        <div className={styles.tableHead}>
                            <div className={styles.tableRow}>
                                <div className={`${styles.tableCell} ${styles.tableHeadCell}`}>
                                    <span>File Name</span>
                                    <svg className={styles.sortIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div className={`${styles.tableCell} ${styles.tableHeadCell}`}>
                                    <span>Code Smells</span>
                                    <svg className={styles.sortIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div className={`${styles.tableCell} ${styles.tableHeadCell}`}>
                                    <span>Classes</span>
                                    <svg className={styles.sortIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div className={`${styles.tableCell} ${styles.tableHeadCell}`}>
                                    <span>Functions</span>
                                    <svg className={styles.sortIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div className={`${styles.tableCell} ${styles.tableHeadCell}`}>
                                    <span>Lines</span>
                                    <svg className={styles.sortIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                    </svg>
                                </div>
                                <div className={`${styles.tableCell} ${styles.tableHeadCell}`}>
                                    Quality Score
                                </div>
                            </div>
                        </div>

                        <div className={styles.tableBody}>
                            {data.treemap.map((module, index) => {
                                const { name, count, num_classes, num_functions, num_lines } = module
                                const nameModule = name.split('/')
                                const fileName = nameModule[nameModule.length - 1]
                                
                                // Calculate quality score (inverse of code smells per line)
                                const qualityScore = num_lines > 0 ? Math.max(0, 100 - Math.round((count*10 / num_lines) * 100)) : 100
                                
                                return (
                                    <div key={name} className={`${styles.tableRow} ${styles.dataRow}`}>
                                        <div className={styles.tableCell}>
                                            <div className={styles.fileInfo}>
                                                {/* <div className={styles.fileIcon}>
                                                    <svg fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                                    </svg>
                                                </div> */}
                                                <div>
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
    )
}
