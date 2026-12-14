export type ActiveTab = 'restaurants' | 'favorites' | 'add'

interface NavbarProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
}

function Navbar({ activeTab, onSelectTab }: NavbarProps) {
  const handleNav = (e: React.MouseEvent, tab: ActiveTab) => {
    e.preventDefault()
    onSelectTab(tab)
  }

  return (
    <nav className="navbar">
      <div className="navbar-brand">Restaurant Tracker</div>
      <ul className="navbar-links">
        <li>
          <a
            href="#restaurants"
            className={activeTab === 'restaurants' ? 'active' : ''}
            onClick={(e) => handleNav(e, 'restaurants')}
          >
            Restaurants
          </a>
        </li>
        <li>
          <a
            href="#favorites"
            className={activeTab === 'favorites' ? 'active' : ''}
            onClick={(e) => handleNav(e, 'favorites')}
          >
            Favorites
          </a>
        </li>
        <li>
          <a
            href="#add"
            className={activeTab === 'add' ? 'active' : ''}
            onClick={(e) => handleNav(e, 'add')}
          >
            Add
          </a>
        </li>
      </ul>
    </nav>
  )
}

export default Navbar