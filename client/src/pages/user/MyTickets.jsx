import { useEffect, useState } from 'react'
import { useAuth } from '../../state/AuthContext.jsx'

export default function MyTickets() {
  const { api } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadTickets = async () => {
      try {
        setLoading(true)
        setError(null)
        const { data } = await api.get('/api/tickets/my')
        setTickets(data)
      } catch (err) {
        console.error('Failed to load tickets:', err)
        setError('Could not load tickets. Please try again later.')
      } finally {
        setLoading(false)
      }
    }

    loadTickets()
  }, [api])

  if (loading) {
    return <div className="card">Loading your tickets…</div>
  }

  if (error) {
    return <div className="card text-red-400">{error}</div>
  }

  if (tickets.length === 0) {
    return <div className="card">You don’t have any tickets yet.</div>
  }

  return (
    <div className="grid3">
      {tickets.map((t) => (
        <div key={t._id} className="card">
          <div className="text-sm text-gray-500">
            {t.bookedAt ? new Date(t.bookedAt).toLocaleString() : 'No date'}
          </div>
          <h3 className="font-bold">{t.event?.title || 'Untitled Event'}</h3>
          <div>Seat #{t.seatNumber}</div>
          {t.qrCode && (
            <img
              src={t.qrCode}
              alt="QR Code"
              className="mt-2 rounded max-w-[120px]"
            />
          )}
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            {t.checkedIn ? 'Checked in' : 'Not checked in'}
          </div>
        </div>
      ))}
    </div>
  )
}
