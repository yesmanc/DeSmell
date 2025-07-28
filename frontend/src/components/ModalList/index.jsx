import styles from './style.module.css'

export default function ModalList({ items, type, onItemClick }) {
  const getBadgeClass = (count, type) => {
    if (type === 'codeSmells') {
      return count > 10 ? styles.badgeHigh : count > 5 ? styles.badgeMedium : styles.badgeLow
    } else if (type === 'modules') {
      return count > 15 ? styles.badgeHigh : count > 8 ? styles.badgeMedium : styles.badgeLow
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
                <p className={styles.modalListTitle}>{name.replaceAll('-', ' ')}</p>
                <p className={styles.modalListSubtitle}>{count} occurrences</p>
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
        }
        return null
      })}
    </div>
  )
}
