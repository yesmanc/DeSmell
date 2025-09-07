import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from "./pages/dashboard"
import RepositoryImport from "./pages/repository-import"
import Overview from './pages/overview'
import Modules from './pages/modules'
import Login from './pages/authentication'
import Projects from './pages/projects'
import QualitySettings from './pages/quality-settings'
import Landing from './pages/landing'

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/repository-import" element={<RepositoryImport />} />
        <Route path="/auth" element={<Login />} />
        <Route path="/dashboard/:projectId" element={<Dashboard />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="modules" element={<Modules />} />
          <Route path="quality-settings" element={<QualitySettings />} />
        </Route>
        <Route path="/projects" element={<Projects />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
