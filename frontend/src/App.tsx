import { useState } from 'react'
import Navbar, { type ActiveTab } from './components/Navbar'
import { AddRestaurantForm } from './components/AddRestaurantForm'
import { RestaurantList } from './components/RestaurantList'
import './App.css'

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('restaurants')
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRestaurantAdded = () => {
    setRefreshKey((prev) => prev + 1)
    setActiveTab('restaurants')
  }

  return (
    <div className="app-shell">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      {activeTab === 'add' && (
        <div>
          <div className="page-header">
            <h1>Add Restaurant</h1>
            <p className="page-subtitle">Save a new spot and dish reviews to your tracker.</p>
          </div>
          <AddRestaurantForm onAdded={handleRestaurantAdded} />
        </div>
      )}

      {activeTab === 'restaurants' && (
        <div>
          <div className="page-header">
            <h1>Restaurants</h1>
            <p className="page-subtitle">All saved spots and dishes.</p>
          </div>
          <RestaurantList refreshKey={refreshKey} />
        </div>
      )}

      {activeTab === 'favorites' && (
        <div>
          <div className="page-header">
            <h1>Favorites</h1>
            <p className="page-subtitle">Your starred go-to places.</p>
          </div>
          <RestaurantList favoritesOnly refreshKey={refreshKey} />
        </div>
      )}
    </div>
  )
}

export default App