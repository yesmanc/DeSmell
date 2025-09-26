import styles from './style.module.css'

export default function ModalList({ items, type, onItemClick }) {
  const getBadgeClass = (count, type) => {
    if (type === 'codeSmells') {
      return count > 10 ? styles.badgeHigh : count > 5 ? styles.badgeMedium : styles.badgeLow
    } else if (type === 'modules') {
      return count > 15 ? styles.badgeHigh : count > 8 ? styles.badgeMedium : styles.badgeLow
    } else if (type === 'duplicatedFiles') {
      return count > 5 ? styles.badgeHigh : count > 2 ? styles.badgeMedium : styles.badgeLow
    } else if (type === 'duplications') {
      return count > 20 ? styles.badgeHigh : count > 10 ? styles.badgeMedium : styles.badgeLow
    }
    return styles.badgeLow
  }

  return (
    <div className={styles.modalList}>
      {items.map((item, index) => {
        if (type === 'codeSmells') {
          const { name, count } = item
          return (
            <div 
              key={name} 
              className={`${styles.modalListItem} ${styles.clickable}`}
              onClick={() => onItemClick && onItemClick(name, name.replaceAll('-', ' '))}
            >
              <div className={styles.modalListRank}>{index + 1}</div>
              <div className={styles.modalListContent}>
                <p className={styles.modalListTitleCapitalized}>{name.replaceAll('-', ' ')}</p>
              </div>
              <div className={`${styles.modalListBadge} ${getBadgeClass(count, type)}`}>
                {count}
              </div>
            </div>
          )
        } else if (type === 'modules') {
          const { module, count } = item
          const fileName = module.split('/').pop()
          return (
            <div 
              key={module} 
              className={`${styles.modalListItem} ${styles.clickable}`}
              onClick={() => onItemClick && onItemClick(module, fileName)}
            >
              <div className={styles.modalListRank}>{index + 1}</div>
              <div className={styles.modalListContent}>
                <p className={styles.modalListTitle}>{fileName}</p>
                <p className={styles.modalListSubtitle}>{module}</p>
              </div>
              <div className={`${styles.modalListBadge} ${getBadgeClass(count, type)}`}>
                {count}
              </div>
            </div>
          )
        } else if (type === 'duplications') {
          const { firstFile, secondFile, lines, format } = item
          const fileName1 = firstFile.name.split('/').pop()
          const fileName2 = secondFile.name.split('/').pop()
          const duplicateId = `${firstFile.name}:${firstFile.start}-${firstFile.end}`
          
          return (
            <div 
              key={duplicateId} 
              className={`${styles.modalListItem} ${styles.clickable}`}
              onClick={() => onItemClick && onItemClick(item, `${fileName1} ↔ ${fileName2}`)}
            >
              <div className={styles.modalListRank}>{index + 1}</div>
              <div className={styles.modalListContent}>
                <p className={styles.modalListTitle}>
                  {fileName1} ↔ {fileName2}
                </p>
                <p className={styles.modalListSubtitle}>
                  {lines} lines • {format} • Lines {firstFile.start}-{firstFile.end} ↔ {secondFile.start}-{secondFile.end}
                </p>
              </div>
              <div className={`${styles.modalListBadge} ${getBadgeClass(lines, type)}`}>
                {lines}
              </div>
            </div>
          )
        } else if (type === 'duplicatedFiles') {
          const { file_name, duplication_count, total_duplicated_lines } = item
          const fileName = file_name.split('/').pop()
          return (
            <div key={file_name} className={styles.modalListItem}>
              <div className={styles.modalListRank}>{index + 1}</div>
              <div className={styles.modalListContent}>
                <p className={styles.modalListTitle}>{fileName}</p>
                <p className={styles.modalListSubtitle}>
                  {file_name} • {total_duplicated_lines} duplicated lines
                </p>
              </div>
              <div className={`${styles.modalListBadge} ${getBadgeClass(duplication_count, type)}`}>
                {duplication_count}
              </div>
            </div>
          )
        }
        return null
      })}
    </div>
  )
}
