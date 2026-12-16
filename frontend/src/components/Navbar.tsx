import { NavLink } from 'react-router-dom'

function Navbar() {
  return (
    <nav className="navbar">
      <NavLink to="/" className="navbar-brand">
        Restaurant Tracker
      </NavLink>
      <ul className="navbar-links">
        <li>
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Restaurants
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/favorites"
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Favorites
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/addrestaurant"
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Add Restaurant
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}

export default Navbar