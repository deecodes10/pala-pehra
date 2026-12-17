import { useState } from 'react'
import './App.css'

function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function checkFrost() {
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/predictions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          latitude: 19.9975,
          longitude: 73.7898
        })
      })

      if (!response.ok) {
        throw new Error('Unable to calculate frost risk')
      }

      setResult(await response.json())

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <h1>Pala Pehra ❄️</h1>
      <p>Frost early-warning companion for farmers</p>
      <h2>Location: Nashik</h2>

      <button onClick={checkFrost} disabled={loading}>
        {loading ? 'Analyzing weather...' : 'Check Frost Risk'}
      </button>

      {error && <p role="alert">{error}</p>}

      {result && (
        <section aria-live="polite">
          <h2>Frost Risk: {result.risk}</h2>

          <p>
            Temperature: {result.critical_hour.temperature}°C
          </p>

          <p>
            Adjusted: {result.critical_hour.adjusted_temperature}°C
          </p>

          <p>{result.critical_hour.reason}</p>
        </section>
      )}
    </main>
  )
}

export default App