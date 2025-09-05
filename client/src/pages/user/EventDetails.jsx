import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../state/AuthContext.jsx'

export default function EventDetails() {
  const { id } = useParams()
  const nav = useNavigate()
  const { api, user } = useAuth()

  const [ev, setEv] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [seat, setSeat] = useState(null)
  const [msg, setMsg] = useState('')
  const [booking, setBooking] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        setSeat(null)
        setMsg('')
        const { data } = await api.get(`/api/events/${id}`)
        setEv(data)
      } catch (e) {
        console.error('Failed to load event:', e)
        setError('Could not load this event. Please try again later.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, api])

  const remaining = useMemo(() => {
    const seats = ev?.seats || []
    return seats.filter(s => !s.reserved).length
  }, [ev])

  const book = async () => {
    if (!user) return nav('/login')
    if (!seat) return setMsg('Please select a seat first.')

    // double-check selected seat isn't reserved anymore
    const chosen = ev?.seats?.find(s => s.number === seat)
    if (!chosen || chosen.reserved) {
      setMsg('Sorry — that seat was just taken. Pick another one.')
      return
    }

    try {
      setBooking(true)
      setMsg('')
      const { data } = await api.post('/api/tickets/book', { eventId: id, seatNumber: seat })
      setMsg(`Booked! Ticket #${data._id}`)
      // Refresh event to reflect the newly reserved seat
      const fresh = await api.get(`/api/events/${id}`)
      setEv(fresh.data)
    } catch (e) {
      console.error('Booking failed:', e)
      setMsg(e?.response?.data?.message || 'Booking failed')
    } finally {
      setBooking(false)
    }
  }

  if (loading) return <div className="card">Loading event…</div>
  if (error) return <div className="card text-red-400">{error}</div>
  if (!ev) return <div className="card">Event not found.</div>

  return (
    <div className="grid2">
      <div className="card">
        <h1 className="text-2xl font-bold">{ev.title}</h1>
        <div className="text-gray-600 dark:text-gray-300 mt-1">{ev.description}</div>
        <div className="mt-2">{new Date(ev.date).toLocaleString()} @ {ev.venue}</div>
        <div className="mt-2">Price: <strong>${ev.price}</strong></div>
        <div className="mt-2">
          Status:{' '}
          <span className="text-xs rounded px-2 py-1 bg-gray-200 dark:bg-neutral-800">
            {ev.status}
          </span>
        </div>
        <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
          Seats left: <strong>{remaining}</strong> / {ev.seats?.length ?? 0}
        </div>
      </div>

      <div className="card">
        <h2 className="font-bold mb-2">Seat Selection</h2>
        <div className="grid grid-cols-8 gap-2">
          {(ev.seats || []).map(s => {
            const isSelected = seat === s.number
            const base =
              'px-3 py-2 rounded text-sm transition border ' +
              (s.reserved
                ? 'bg-gray-300 dark:bg-neutral-700 text-gray-600 dark:text-gray-300 border-transparent cursor-not-allowed'
                : isSelected
                ? 'bg-purple-700 text-white border-purple-700'
                : 'bg-purple-100 dark:bg-neutral-800 text-purple-900 dark:text-gray-100 border-purple-200 dark:border-neutral-700 hover:bg-purple-200 dark:hover:bg-neutral-700')
            return (
              <button
                key={s.number}
                disabled={s.reserved}
                className={base}
                onClick={() => setSeat(s.number)}
                title={s.reserved ? 'Reserved' : `Seat #${s.number}`}
              >
                {s.number}
              </button>
            )
          })}
        </div>

        <button className="btn mt-3" onClick={book} disabled={!seat || booking}>
          {booking ? 'Booking…' : `Book Seat${seat ? ` #${seat}` : ''}`}
        </button>

        {msg && (
          <div className="mt-2 text-sm">
            {msg}{' '}
            {msg.startsWith('Booked!') && (
              <Link to="/tickets" className="underline ml-1">View My Tickets</Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
