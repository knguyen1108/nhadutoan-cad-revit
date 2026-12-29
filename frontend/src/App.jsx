import { useEffect, useState } from 'react'
import { HomePage } from './pages/HomePage.jsx'
import { WorkspacePage } from './pages/WorkspacePage.jsx'
import { Toast } from './components/common/Badge.jsx'

function parseRoute() {
  const hash = window.location.hash || '#/'
  const match = hash.match(/^#\/projects\/([^/]+)/)
  return match ? { page: 'workspace', projectId: decodeURIComponent(match[1]) } : { page: 'home', projectId: null }
}

export default function App() {
  const [route, setRoute] = useState(parseRoute)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const onHash = () => setRoute(parseRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    window.clearTimeout(window.__toastTimer)
    window.__toastTimer = window.setTimeout(() => setToast(null), 4000)
  }

  const openProject = (id) => {
    window.location.hash = `#/projects/${encodeURIComponent(id)}`
  }

  const goHome = () => {
    window.location.hash = '#/'
  }

  return (
    <>
      {route.page === 'workspace' && route.projectId ? (
        <WorkspacePage projectId={route.projectId} onBack={goHome} onToast={showToast} />
      ) : (
        <HomePage onOpenProject={openProject} onToast={showToast} />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}
