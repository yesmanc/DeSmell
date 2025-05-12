import React, { useState, PureComponent } from 'react'
import styles from './style.module.css'
import { useOutletContext } from 'react-router-dom'

import { Treemap, ResponsiveContainer } from 'recharts'

export default function Overview() {
  const { data } = useOutletContext()
  const [isExpanded, setIsExpanded] = useState(false)

  let counts = []
  for (let i = 0; i < data["treemap"].length; i++) {
    counts.push(data["treemap"][i]['count'])
  }

  let max = Math.max(...counts)
  let min = Math.min(...counts)

  // scale counts array
  for (let i = 0; i < counts.length; i++) {
    counts[i] = ((counts[i] - min) / (max - min))
  }

  let colors = []
  // make count as the intensity of red
  for (let i = 0; i < counts.length; i++) {
    let red = Math.floor(counts[i] * 255)
    let green = 255 - red
    colors.push(`rgb(${red}, ${green}, 0)`)
  }

  console.log(counts)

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
        className={`${styles.leadboard} ${isExpanded ? styles.expanded : ''}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3>TREEMAP</h3>
        <ResponsiveContainer
          key={isExpanded ? 'expanded' : 'collapsed'}
          className={styles.treemap}
          width="100%"
          height="100%"
        >
          <Treemap
            data={data["treemap"]}
            dataKey="num_lines"
            nameKey="name"
            stroke="#fff"
            fill="#8884d8"
            isAnimationActive={false}
            content={<CustomizedContent colors={colors} />}
          />
        </ResponsiveContainer>
      </div>
    </section>
  );
}

class CustomizedContent extends PureComponent {
  render() {
    const { root, depth, x, y, width, height, index, payload, colors, rank, name } = this.props;

    if (!name) {
      return null;
    }

    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: colors[index],
            stroke: '#fff',
          }}
        />
        <text
          x={x + width / 2}
          y={y + height / 2}
          fill="#fff"
          textAnchor="middle"
          dominantBaseline="middle">
          {name.split('/')[name.split('/').length - 1]}
        </text>
      </g>
    );
  }
}
