import { useState } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import { AddRestaurantForm } from './components/AddRestaurantForm'
import { RestaurantList } from './components/RestaurantList'
import './App.css'

function AppContent() {
  const [refreshKey, setRefreshKey] = useState(0)
  const navigate = useNavigate()

  const handleRestaurantAdded = () => {
    setRefreshKey((prev) => prev + 1)
    navigate('/')
  }

  return (
    <div className="app-shell">
      <Navbar />

      <Routes>
        <Route
          path="/"
          element={
            <div>
              <div className="page-header">
                <h1>Restaurants</h1>
                <p className="page-subtitle">All saved spots and dishes.</p>
              </div>
              <RestaurantList refreshKey={refreshKey} />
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
              <RestaurantList favoritesOnly refreshKey={refreshKey} />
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
              <AddRestaurantForm onAdded={handleRestaurantAdded} />
            </div>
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