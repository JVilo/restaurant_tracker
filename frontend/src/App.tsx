import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import { AddRestaurantForm } from './components/AddRestaurantForm'
import { RestaurantList } from './components/RestaurantList'
import { RestaurantDetailPage } from './components/RestaurantDetailPage'
import { StatusBanner, type NoticeType } from './components/StatusBanner'
import './App.css'

interface Notice {
  message: string
  type: NoticeType
}

function AppContent() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const navigate = useNavigate()

  const showNotice = useCallback((message: string, type: NoticeType = 'error') => {
    setNotice({ message, type })
  }, [])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(null), 4500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const handleRestaurantAdded = () => {
    setRefreshKey((prev) => prev + 1)
    showNotice('Restaurant saved.', 'success')
    navigate('/')
  }

  return (
    <div className="app-shell">
      <Navbar />
      {notice && (
        <StatusBanner
          message={notice.message}
          type={notice.type}
          onDismiss={() => setNotice(null)}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <div>
              <div className="page-header">
                <h1>Restaurants</h1>
                <p className="page-subtitle">All saved spots and dishes.</p>
              </div>
              <RestaurantList refreshKey={refreshKey} onNotice={showNotice} />
            </div>
          }
        />

        <Route
          path="/favorites"
          element={
            <div>
              <div className="page-header">
                <h1>Favorites</h1>
                <p className="page-subtitle">Your starred go-to places.</p>
              </div>
              <RestaurantList favoritesOnly refreshKey={refreshKey} onNotice={showNotice} />
            </div>
          }
        />

        <Route
          path="/addrestaurant"
          element={
            <div>
              <div className="page-header">
                <h1>Add Restaurant</h1>
                <p className="page-subtitle">Save a new spot and dish reviews to your tracker.</p>
              </div>
              <AddRestaurantForm onAdded={handleRestaurantAdded} onNotice={showNotice} />
            </div>
          }
        />
        <Route
          path="/restaurants/:restaurantId"
          element={
            <RestaurantDetailPage
              onError={showNotice}
              onSaved={(message) => showNotice(message, 'success')}
            />
          }
        />
        <Route
          path="/restaurants/:restaurantId/edit"
          element={
            <RestaurantDetailPage
              onError={showNotice}
              onSaved={(message) => showNotice(message, 'success')}
            />
          }
        />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App