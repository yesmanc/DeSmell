import { useOutletContext } from 'react-router-dom'
import styles from './style.module.css'

export default function Modules() {
    const { data } = useOutletContext()
    console.log(data)
    return (
        <section className={styles.modules}>
            <div className={styles.files}>
                <div className={styles.modules_header}>
                    <p>FILES</p>
                    <p>Nº CODE SMELLS</p>
                    <p>Nº CLASSES</p>
                    <p>Nº FUNCTIONS</p>
                    <p>Nº LINES</p>
                </div>
                {data["treemap"].map(value => {
                    const { name, count, num_classes, num_functions, num_lines } = value
                    let name_module = name.split('/')
                    let n = name_module.length
                    let name_module_final = name_module[n - 1]
                    return (
                        <div key={name} className={styles.module}>
                            <p>{name_module_final}</p>
                            <p>{count}</p>
                            <p>{num_classes}</p>
                            <p>{num_functions}</p>
                            <p>{num_lines}</p>
                        </div>
                    )
                })}
            </div>
        </section>
    )
}

