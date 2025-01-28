import { Routes, Route } from 'react-router-dom'
import Dashboard from "./pages/dashboard"
import Landing from "./pages/landing"

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard" element={<Dashboard />}/>
    </Routes>
  )
}

export default App