import { useState, useEffect, useRef } from 'react'
import { translations, farmTranslations } from './translations'
import Recommendations from './Recommendations'
import Assistant from './Assistant'
import './App.css'

const ui = {
  en: {
    headline: 'A little warmth for every cold night.', start: 'Check my farm',
    forecast: "Tonight's frost outlook", emptyTitle: 'Know before the frost arrives.',
    emptyText: 'Choose your farm location, crop and growth stage to receive a personalized frost assessment.',
    criticalHour: 'Critical forecast hour', wind: 'Wind speed', cloud: 'Cloud cover',
    source: 'Weather data: Open-Meteo', disclaimer: 'Experimental frost risk estimate. Follow local agricultural advisories.',
    selectedFarm: 'Your farm', powered: 'Built with AWS Strands Agents & SAM',
    hourly: 'Explore hourly forecast', time: 'Time', estimate: 'Estimated risk'
  },
  hi: {
    headline: 'हर सर्द रात के लिए थोड़ी सी गर्माहट।', start: 'अपने खेत की जाँच करें',
    forecast: 'आज रात पाले का पूर्वानुमान', emptyTitle: 'पाला पड़ने से पहले जानें।',
    emptyText: 'पाले का जोखिम जानने के लिए स्थान, फसल और उसकी अवस्था चुनें।',
    criticalHour: 'महत्वपूर्ण पूर्वानुमान समय', wind: 'हवा की गति', cloud: 'बादल',
    source: 'मौसम डेटा: Open-Meteo', disclaimer: 'यह पाले के जोखिम का प्रारंभिक अनुमान है। स्थानीय कृषि सलाह का पालन करें।',
    selectedFarm: 'आपका खेत', powered: 'AWS Strands Agents और SAM के साथ निर्मित',
    hourly: 'प्रति घंटे का पूर्वानुमान', time: 'समय', estimate: 'अनुमानित जोखिम'
  },
  mr: {
    headline: 'प्रत्येक थंड रात्रीसाठी थोडीशी ऊब.', start: 'माझे शेत तपासा',
    forecast: 'आज रात्रीच्या दंवाचा अंदाज', emptyTitle: 'दंव पडण्याआधी सावध व्हा.',
    emptyText: 'दंवाचा धोका जाणून घेण्यासाठी शेताचे ठिकाण, पीक आणि वाढीची अवस्था निवडा.',
    criticalHour: 'महत्त्वाची अंदाजित वेळ', wind: 'वाऱ्याचा वेग', cloud: 'ढगांचे प्रमाण',
    source: 'हवामान माहिती: Open-Meteo', disclaimer: 'हा दंवाच्या धोक्याचा प्राथमिक अंदाज आहे. स्थानिक कृषी सल्ल्याचे पालन करा.',
    selectedFarm: 'आपले शेत', powered: 'AWS Strands Agents आणि SAM वापरून निर्मित',
    hourly: 'तासानुसार हवामान अंदाज', time: 'वेळ', estimate: 'अंदाजित धोका'
  }
}

const reasons = {
  'Clear sky and calm wind': 'clear',
  'Partly cloudy sky and calm wind': 'cloudy',
  'Limited radiative cooling': 'limited'
}

function formatTime(value) {
  return typeof value === 'string' ? value.replace('T', ' · ') : '—'
}

function App() {
  const shellRef = useRef(null)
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
  const u = ui[lang]

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  // Scroll-linked motion measures stable wrappers, never moving cards.
  // Values follow scrolling in both directions; the DOM layout stays fixed.
  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const hero = shell.querySelector('.hero')
    const scenes = Array.from(shell.querySelectorAll('.scene-slot'))
    const clamp = (value) => Math.min(1, Math.max(0, value))
    let frame = 0

    function update() {
      frame = 0
      const height = window.innerHeight
      const maxScroll = document.documentElement.scrollHeight - height
      shell.style.setProperty('--scroll-progress',
        String(maxScroll > 0 ? clamp(window.scrollY / maxScroll) : 0))

      if (motion.matches) {
        if (hero) {
          hero.style.removeProperty('--camera-y')
          hero.style.removeProperty('--camera-scale')
        }
        scenes.forEach(scene => scene.style.removeProperty('--arrival'))
        return
      }

      if (hero) {
        const rect = hero.getBoundingClientRect()
        const progress = clamp((-rect.top) / Math.max(rect.height, 1))
        hero.style.setProperty('--camera-y', `${progress * 36}px`)
        hero.style.setProperty('--camera-scale', String(1.045 + progress * 0.07))
      }

      // 0 at the bottom edge, 1 before reaching the viewport centre.
      // Stagger adjacent cards slightly without timers or hidden content.
      scenes.forEach((scene, index) => {
        const top = scene.getBoundingClientRect().top
        const delay = window.innerWidth > 900 && index % 2 ? 0.045 : 0
        const entry = height * (0.98 - delay)
        const restingTop = Math.min(entry - 1,
          Math.max(height * 0.50, top + window.scrollY - maxScroll + 12))
        const raw = maxScroll <= 0 ? 1 : clamp((entry - top) / (entry - restingTop))
        const eased = raw * raw * (3 - 2 * raw)
        scene.style.setProperty('--arrival', eased.toFixed(4))
      })
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null
    observer?.observe(shell)
    scenes.forEach(scene => observer?.observe(scene))

    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
      observer?.disconnect()
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [result])

  function moveLantern(event) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const hero = event.currentTarget
    const rect = hero.getBoundingClientRect()
    hero.style.setProperty('--lantern-x', `${event.clientX - rect.left}px`)
    hero.style.setProperty('--lantern-y', `${event.clientY - rect.top}px`)
    hero.classList.add('lantern-active')
  }

  async function searchLocation(event) {
    event.preventDefault()
    if (search.trim().length < 2) return
    setError('')
    setSearching(true)
    setLocations([])
    setSelected(null)
    setResult(null)
    try {
      const response = await fetch(`/api/locations?name=${encodeURIComponent(search.trim())}`)
      if (!response.ok) throw new Error()
      const data = await response.json()
      if (!Array.isArray(data)) throw new Error()
      setLocations(data)
      if (!data.length) setError('notFound')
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: selected.latitude, longitude: selected.longitude, crop, stage })
      })
      if (!response.ok) throw new Error()
      setResult(await response.json())
    } catch {
      setError('predictionError')
    } finally {
      setLoading(false)
    }
  }

  const hour = result?.critical_hour
  const riskClass = String(result?.risk || '').toLowerCase()

  return (
    <div className="app-shell" ref={shellRef}>
      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon" aria-hidden="true">❅</span><span>{t.title}</span>
        </a>
        <label className="language-control">
          <span>{t.language}</span>
          <select aria-label={t.language} value={lang} onChange={e => setLang(e.target.value)}>
            <option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option>
          </select>
        </label>
      </header>
      <section id="home" className="hero" onPointerMove={moveLantern} onPointerLeave={e => e.currentTarget.classList.remove('lantern-active')}>
        <div className="hero-art" aria-hidden="true" />
        <div className="snow-layer" aria-hidden="true">
          {Array.from({length: 18}, (_, i) => <span key={i} className="snowflake" style={{
            '--x': `${(i * 37 + 11) % 100}%`, '--delay': `${-i * 1.7}s`,
            '--duration': `${12 + i % 7}s`, '--size': `${2 + i % 3}px`
          }} />)}
        </div>
        <div className="hero-content">
          <h1>{u.headline}</h1><p>{t.tagline}</p>
          <a className="hero-button" href="#my-farm">{u.start}<span aria-hidden="true">↘</span></a>
        </div>
      </section>
      <main className="dashboard">
        <div className="dashboard-grid">
          <div id="my-farm" className="scene-slot scene-left">
          <section className="panel farm-panel scene-panel">
            <div className="section-heading"><span className="section-icon" aria-hidden="true">⌖</span><h2>{u.selectedFarm}</h2></div>
            <form className="search-form" onSubmit={searchLocation}>
              <label htmlFor="location-search">{t.findLocation}</label>
              <div className="search-row">
                <input id="location-search" placeholder={t.placeholder} value={search} onChange={e => setSearch(e.target.value)} disabled={loading || searching} />
                <button type="submit" className="search-button" disabled={searching || loading || search.trim().length < 2}>{searching ? t.searching : t.search}</button>
              </div>
            </form>
            {locations.length > 0 && !selected && <div className="location-list">
              {locations.map((location, index) => <button key={index} className="location-option" disabled={loading} onClick={() => { setSelected(location); setResult(null); setError('') }}>
                <span>{[location.name, location.district, location.state].filter(Boolean).join(', ')}</span><span aria-hidden="true">↗</span>
              </button>)}
            </div>}
            {selected && <div className="farm-details">
              <div className="selected-location">
                <span className="location-dot" aria-hidden="true" />
                <div><strong>{selected.name}</strong><small>{selected.state}</small></div>
                <button type="button" className="change-location" aria-label={t.findLocation} disabled={loading} onClick={() => {setSelected(null); setResult(null); setError('')}}>↺</button>
              </div>
              <div className="field">
                <label htmlFor="crop">{farm.cropLabel}</label>
                <select id="crop" value={crop} disabled={loading} onChange={e => {setCrop(e.target.value); setResult(null)}}>
                  <option value="">{farm.choose}</option>
                  {Object.entries(farm.crops).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="stage">{farm.stageLabel}</label>
                <select id="stage" value={stage} disabled={loading} onChange={e => {setStage(e.target.value); setResult(null)}}>
                  <option value="">{farm.choose}</option>
                  {Object.entries(farm.stages).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                </select>
              </div>
              <button className="primary-button" onClick={checkFrost} disabled={loading || !crop || !stage}>
                {loading && <span className="spinner" aria-hidden="true" />}
                {loading ? t.analyzing : t.checkRisk}
                {!loading && <span className="button-snowflake" aria-hidden="true">❄</span>}
              </button>
            </div>}
            {error && <p className="error-message" role="alert">{t[error]}</p>}
          </section>
          </div>
          <div className="scene-slot scene-right">
          <section className={`panel outlook-panel scene-panel ${riskClass}`} aria-live="polite">
            <div className="section-heading"><span className="section-icon" aria-hidden="true">❄</span><h2>{u.forecast}</h2></div>
            {loading ? <div className="empty-state"><div className="loading-orb" aria-hidden="true">❄</div><h3>{t.analyzing}</h3></div>
              : !result ? <div className="empty-state"><div className="frost-orb" aria-hidden="true">❅</div><h3>{u.emptyTitle}</h3><p>{u.emptyText}</p></div>
              : <div className="result-content">
                <div className="risk-banner">
                  <div><span className="muted-label">{u.estimate}</span><h3>{t[result.risk] || result.risk}</h3></div>
                  <span className="risk-symbol" aria-hidden="true">{result.risk === 'HIGH' ? '!' : result.risk === 'LOW' ? '✓' : '❄'}</span>
                </div>
                <div className="critical-time">{u.criticalHour}<strong>{formatTime(hour?.time)}</strong></div>
                <div className="weather-grid">
                  <div className="weather-tile"><span>{t.temperature}</span><strong>{hour?.temperature ?? '—'}<small>°C</small></strong></div>
                  <div className="weather-tile"><span>{t.adjusted}</span><strong>{hour?.adjusted_temperature ?? '—'}<small>°C</small></strong></div>
                  <div className="weather-tile"><span>{u.wind}</span><strong>{hour?.wind_speed ?? '—'}<small> km/h</small></strong></div>
                  <div className="weather-tile"><span>{u.cloud}</span><strong>{hour?.cloud_cover ?? '—'}<small>%</small></strong></div>
                </div>
                <p className="weather-reason">{t[reasons[hour?.reason]] || hour?.reason}</p>
                {result.crop_context && <div className="crop-context">
                  <span>{farm.crops[result.crop_context.crop] || result.crop_context.crop}</span>
                  <span>{farm.stages[result.crop_context.stage] || result.crop_context.stage}</span>
                  {result.crop_context.sensitive_stage && <p>{farm.sensitive}</p>}
                </div>}
                {result.hourly_analysis?.length > 0 && <details className="hourly-details">
                  <summary>{u.hourly}</summary><div className="table-scroll"><table>
                    <thead><tr><th>{u.time}</th><th>{t.temperature}</th><th>{t.adjusted}</th></tr></thead>
                    <tbody>{result.hourly_analysis.map((item, i) => <tr key={i}><td>{formatTime(item.time)}</td><td>{item.temperature}°C</td><td>{item.adjusted_temperature}°C</td></tr>)}</tbody>
                  </table></div>
                </details>}
                <p className="forecast-disclaimer">{u.disclaimer}</p>
              </div>}
          </section>
          </div>
        </div>
        {result && <div className="support-grid">
          <div className="scene-slot scene-left"><section className="panel support-card scene-panel"><Recommendations recommendations={result.recommendations || []} lang={lang} /></section></div>
          <div className="scene-slot scene-right"><section className="panel support-card assistant-panel scene-panel"><Assistant key={`${result.prediction_id}-${lang}`} predictionId={result.prediction_id} lang={lang} /></section></div>
        </div>}
      </main>
      <footer className="footer"><span>❅ {t.title}</span><span>{u.powered}</span><span>{u.source}</span></footer>
    </div>
  )
}

export default App
