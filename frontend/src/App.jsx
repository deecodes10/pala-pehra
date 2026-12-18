import { useState, useEffect } from 'react'
import { translations, farmTranslations } from './translations'
import Recommendations from './Recommendations'
import Assistant from './Assistant'
import './App.css'

function App() {

  const [lang, setLang] = useState('en')
  const [search, setSearch] = useState('')
  const [locations, setLocations] = useState([])
  const [selected, setSelected] = useState(null)
  const [crop, setCrop] = useState('')
  const [stage, setStage] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')

  const t = translations[lang]
  const farm = farmTranslations[lang]

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const reasons = {
    "Clear sky and calm wind": "clear",
    "Partly cloudy sky and calm wind": "cloudy",
    "Limited radiative cooling": "limited"
  }


  async function searchLocation(event) {

    event.preventDefault()

    setError('')
    setSearching(true)
    setLocations([])
    setSelected(null)
    setResult(null)

    try {

      const response = await fetch(
        `/api/locations?name=${encodeURIComponent(search.trim())}`
      )

      if (!response.ok) {
        throw new Error()
      }

      const data = await response.json()

      setLocations(data)

      if (data.length === 0) {
        setError('notFound')
      }

    } catch {
      setError('searchError')

    } finally {
      setSearching(false)
    }
  }


  async function checkFrost() {

    if (!selected || !crop || !stage) return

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
          latitude: selected.latitude,
          longitude: selected.longitude,
          crop: crop,
          stage: stage
        })
      })

      if (!response.ok) {
        throw new Error()
      }

      const data = await response.json()

      setResult(data)

    } catch {
      setError('predictionError')

    } finally {
      setLoading(false)
    }
  }


  return (

    <main>

      {/* Language selector */}

      <label>

        {t.language}: {' '}

        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
          <option value="mr">मराठी</option>
        </select>

      </label>


      {/* Header */}

      <h1>{t.title} ❄️</h1>

      <p>{t.tagline}</p>


      {/* Location search */}

      <h2>{t.findLocation}</h2>

      <form onSubmit={searchLocation}>

        <input
          type="text"
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={loading || searching}
        />

        <button
          disabled={
            searching ||
            loading ||
            search.trim().length < 2
          }
        >
          {searching ? t.searching : t.search}
        </button>

      </form>


      {/* Search results */}

      {locations.map((location, index) => (

        <div key={index}>

          <button
            disabled={loading}
            onClick={() => {
              setSelected(location)
              setResult(null)
              setError('')
            }}
          >

            {[
              location.name,
              location.district,
              location.state
            ].filter(Boolean).join(', ')}

          </button>

        </div>

      ))}


      {/* Farmer details */}

      {selected && (

        <section>

          <h2>
            {t.selected}: {selected.name}
          </h2>

          <p>{selected.state}</p>


          {/* Crop selection */}

          <div>

            <label>

              {farm.cropLabel}: {' '}

              <select
                value={crop}
                disabled={loading}
                onChange={(e) => {
                  setCrop(e.target.value)
                  setResult(null)
                }}
              >

                <option value="">
                  {farm.choose}
                </option>

                {Object.entries(farm.crops).map(
                  ([key, name]) => (

                    <option key={key} value={key}>
                      {name}
                    </option>

                  )
                )}

              </select>

            </label>

          </div>


          {/* Growth stage selection */}

          <div>

            <label>

              {farm.stageLabel}: {' '}

              <select
                value={stage}
                disabled={loading}
                onChange={(e) => {
                  setStage(e.target.value)
                  setResult(null)
                }}
              >

                <option value="">
                  {farm.choose}
                </option>

                {Object.entries(farm.stages).map(
                  ([key, name]) => (

                    <option key={key} value={key}>
                      {name}
                    </option>

                  )
                )}

              </select>

            </label>

          </div>


          {/* Prediction button */}

          <button
            onClick={checkFrost}
            disabled={loading || !crop || !stage}
          >

            {loading ? t.analyzing : t.checkRisk}

          </button>

        </section>

      )}


      {/* Error handling */}

      {error && <p role="alert">{t[error]}</p>}


      {/* Prediction results */}

      {result && (

        <section aria-live="polite">

          <h2>
            {t.frostRisk}: {t[result.risk]}
          </h2>

          <p>
            {t.temperature}:
            {' '}{result.critical_hour.temperature}°C
          </p>

          <p>
            {t.adjusted}:
            {' '}{result.critical_hour.adjusted_temperature}°C
          </p>

          <p>
            {t[reasons[result.critical_hour.reason]]
              || result.critical_hour.reason}
          </p>


          {/* Crop vulnerability */}

          {result.crop_context && (

            <div>

              <p>
                {farm.cropLabel}:
                {' '}{farm.crops[result.crop_context.crop]}
              </p>

              <p>
                {farm.stageLabel}:
                {' '}{farm.stages[result.crop_context.stage]}
              </p>

              {result.crop_context.sensitive_stage && (
                <p>{farm.sensitive}</p>
              )}

            </div>

          )}

        </section>

      )}


      {/* Protection plan and audio */}

      {result && (

        <Recommendations
          recommendations={result.recommendations}
          lang={lang}
        />

      )}


      {/* AI Assistant */}

      {result && (

        <Assistant
          key={`${result.prediction_id}-${lang}`}
          predictionId={result.prediction_id}
          lang={lang}
        />

      )}

    </main>

  )
}

export default App