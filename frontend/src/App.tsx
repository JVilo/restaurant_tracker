import { useState } from 'react'
import Navbar from './components/Navbar'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="App">
      <Navbar />
      <div>
        <h1>Restaurant Tracker</h1>
      </div>
    </div>
  )
}

export default App
