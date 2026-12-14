import { useState } from 'react'
import Navbar, { type ActiveTab } from './components/Navbar'
import { AddRestaurantForm } from './components/AddRestaurantForm'
import './App.css'

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('add')

  return (
    <div className="app-shell">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      {activeTab === 'add' && (
        <div>
          <div className="page-header">
            <h1>Add Restaurant</h1>
            <p className="page-subtitle">Save a new spot to your tracker.</p>
          </div>
          <AddRestaurantForm onAdded={() => setActiveTab('restaurants')} />
        </div>
      )}

      {activeTab === 'restaurants' && (
        <div className="page-header">
          <h1>Restaurants</h1>
        </div>
      )}

      {activeTab === 'favorites' && (
        <div className="page-header">
          <h1>Favorites</h1>
        </div>
      )}
    </div>
  )
}

export default App