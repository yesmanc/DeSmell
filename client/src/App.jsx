import { Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from "./pages/dashboard"
import Landing from "./pages/landing"
import Overview from './pages/overview'
import Modules from './pages/modules'

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard" element={<Dashboard />}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<Overview />} />
        <Route path="modules" element={<Modules />} />
      </Route>
    </Routes>
  )
}

export default App