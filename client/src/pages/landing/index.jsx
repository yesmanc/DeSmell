import './style.css'
import clip from './assets/clip.svg'

const Landing = () => {
  return (
    <div className='content'>
      <p>Import from Gitlab, Github</p>
      
      <div className='input'>
        <img src={clip} alt="Clip Icon" />      
        <input type="text" />
      </div>
    </div>
  )
}

export default Landing