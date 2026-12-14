function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-brand">Restaurant Tracker</div>
      <ul className="navbar-links">
        <li>
          <a href="/restaurants">Restaurants</a>
        </li>
          <li>
              <a href="/favorites">Favorites</a>
          </li>
        <li>
          <a href="/add">Add</a>
        </li>
      </ul>
    </nav>
  )
}

export default Navbar