import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { restaurantsApi, type Restaurant, type RestaurantUpdate } from '../api/restaurants'
import { parseCuisines } from '../utils/ratings'
import { EditRestaurantForm } from './EditRestaurantForm'
import { StarDisplay } from './StarRating'

interface RestaurantDetailPageProps {
  onError: (message: string) => void
  onSaved: (message: string) => void
}

export function RestaurantDetailPage({ onError, onSaved }: RestaurantDetailPageProps) {
  const { restaurantId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(() => location.pathname.endsWith('/edit'))

  useEffect(() => {
    let active = true

    async function loadRestaurant() {
      const id = Number(restaurantId)
      if (!Number.isInteger(id) || id < 1) {
        onError('Restaurant not found')
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const result = await restaurantsApi.get(id)
        if (active) setRestaurant(result)
      } catch (error: unknown) {
        if (active) {
          onError(error instanceof Error ? error.message : 'Failed to load restaurant')
          setRestaurant(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadRestaurant()
    return () => {
      active = false
    }
  }, [restaurantId, onError])

  const saveRestaurant = async (id: number, payload: RestaurantUpdate): Promise<boolean> => {
    setSaving(true)
    try {
      const updated = await restaurantsApi.update(id, payload)
      setRestaurant(updated)
      setEditing(false)
      navigate(`/restaurants/${id}`, { replace: true })
      onSaved('Restaurant updated.')
      return true
    } catch (error: unknown) {
      onError(error instanceof Error ? error.message : 'Failed to update restaurant')
      return false
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--muted)' }}>Loading restaurant...</p>
  }

  if (!restaurant) {
    return (
      <div className="form-card">
        <p>Restaurant could not be found.</p>
        <Link className="btn" to="/">
          Back to restaurants
        </Link>
      </div>
    )
  }

  const cuisines = parseCuisines(restaurant.cuisine)
  const cancelEditing = () => {
    setEditing(false)
    navigate(`/restaurants/${restaurant.id}`, { replace: true })
  }

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <Link className="back-link" to="/">
        ← Back to restaurants
      </Link>

      <section className="form-card restaurant-detail">
        {editing ? (
          <>
            <h1>Edit {restaurant.name}</h1>
            <EditRestaurantForm
              restaurant={restaurant}
              busy={saving}
              onCancel={cancelEditing}
              onValidationError={onError}
              onSave={saveRestaurant}
            />
          </>
        ) : (
          <>
            <div className="restaurant-detail-heading">
              <div>
                <h1>{restaurant.name}</h1>
                {cuisines.length > 0 && (
                  <div className="restaurant-cuisines">
                    {cuisines.map((cuisine) => (
                      <span className="cuisine-tag" key={cuisine.toLowerCase()}>
                        {cuisine}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <StarDisplay rating={restaurant.rating} />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setEditing(true)
                  navigate(`/restaurants/${restaurant.id}/edit`)
                }}
              >
                Edit restaurant
              </button>
            </div>

            <h2>Dishes</h2>
            {restaurant.dishes.length === 0 ? (
              <p className="detail-empty">No dishes have been added yet.</p>
            ) : (
              <ul className="dish-list">
                {restaurant.dishes.map((dish) => (
                  <li className="dish-detail" key={dish.id ?? dish.name}>
                    <div className="dish-detail-heading">
                      <h3>{dish.name}</h3>
                      <StarDisplay rating={dish.rating} />
                    </div>
                    {dish.comment && <p>{dish.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  )
}
