import { useEffect, useRef, useState } from 'react'

const labels = {
  en: {
    title: 'Ask Pala Pehra',
    description: 'Ask about your frost forecast and crop protection plan.',
    placeholder: 'Ask your question...',
    ask: 'Ask Assistant',
    thinking: 'Analyzing your question...',
    error: 'Assistant is temporarily unavailable. Your protection plan is still available.',
    disclaimer: 'AI-generated explanation. Follow local agricultural guidance.',
    listen: 'Listen to answer',
    preparing: 'Preparing audio...',
    replay: 'Replay answer',
    stop: 'Stop',
    voiceError: 'Audio is temporarily unavailable. Please try again.',
    voiceReady: 'Use the play button if audio does not start automatically.',
    questions: [
      'Why is my crop at risk tonight?',
      'What precautions should I consider?',
      'Which hour is most concerning?'
    ]
  },
  hi: {
    title: 'पाला पहरा से पूछें',
    description: 'अपने मौसम के अनुमान और फसल सुरक्षा योजना के बारे में पूछें।',
    placeholder: 'अपना सवाल पूछें...',
    ask: 'सवाल पूछें',
    thinking: 'आपके सवाल का विश्लेषण जारी है...',
    error: 'सहायक अभी उपलब्ध नहीं है। आपकी सुरक्षा योजना उपलब्ध है।',
    disclaimer: 'AI द्वारा तैयार जानकारी। स्थानीय कृषि सलाह का पालन करें।',
    listen: 'जवाब सुनें',
    preparing: 'आवाज़ तैयार हो रही है...',
    replay: 'फिर से सुनें',
    stop: 'रोकें',
    voiceError: 'आवाज़ अभी उपलब्ध नहीं है। फिर से कोशिश करें।',
    voiceReady: 'आवाज़ शुरू न हो तो प्ले बटन दबाएं।',
    questions: [
      'आज रात मेरी फसल को खतरा क्यों है?',
      'मुझे क्या सावधानियां रखनी चाहिए?',
      'कौन सा समय सबसे चिंताजनक है?'
    ]
  },
  mr: {
    title: 'पाला पहराला विचारा',
    description: 'हवामानाचा अंदाज आणि पीक संरक्षण योजनेबद्दल विचारा.',
    placeholder: 'आपला प्रश्न विचारा...',
    ask: 'प्रश्न विचारा',
    thinking: 'आपल्या प्रश्नाचे विश्लेषण सुरू आहे...',
    error: 'सहाय्यक सध्या उपलब्ध नाही. आपली संरक्षण योजना उपलब्ध आहे.',
    disclaimer: 'AI द्वारे तयार केलेली माहिती. स्थानिक कृषी सल्ल्याचे पालन करा.',
    listen: 'उत्तर ऐका',
    preparing: 'आवाज तयार होत आहे...',
    replay: 'पुन्हा ऐका',
    stop: 'थांबवा',
    voiceError: 'आवाज सध्या उपलब्ध नाही. पुन्हा प्रयत्न करा.',
    voiceReady: 'आवाज सुरू न झाल्यास प्ले बटण दाबा.',
    questions: [
      'आज रात्री माझ्या पिकाला धोका का आहे?',
      'मी कोणती काळजी घ्यावी?',
      'कोणत्या वेळी सर्वाधिक धोका आहे?'
    ]
  }
}

function AnswerAudio({ answer, lang, t }) {
  const [audioUrl, setAudioUrl] = useState('')
  const [preparing, setPreparing] = useState(false)
  const [voiceError, setVoiceError] = useState(false)
  const audioRef = useRef(null)
  const requestRef = useRef(null)
  const urlRef = useRef('')

  useEffect(() => {
    return () => {
      requestRef.current?.abort()
      requestRef.current = null
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = ''
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    return () => audio?.pause()
  }, [audioUrl])

  function stopAudio() {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
  }

  async function listen() {
    if (requestRef.current) return

    if (audioUrl && audioRef.current) {
      stopAudio()
      try {
        await audioRef.current.play()
      } catch {
        // Native audio controls remain available if autoplay is blocked.
      }
      return
    }

    const controller = new AbortController()
    requestRef.current = controller
    setPreparing(true)
    setVoiceError(false)
    const timer = window.setTimeout(() => controller.abort(), 50000)

    try {
      const response = await fetch('/api/assistant/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: answer + '\n' + t.disclaimer, lang }),
        signal: controller.signal
      })

      if (!response.ok) throw new Error('Voice request failed')
      const blob = await response.blob()
      if (!blob.size || !blob.type.startsWith('audio/')) throw new Error('Invalid audio')
      if (controller.signal.aborted || requestRef.current !== controller) return

      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setAudioUrl(url)
    } catch {
      if (requestRef.current === controller) setVoiceError(true)
    } finally {
      clearTimeout(timer)
      if (requestRef.current === controller) {
        requestRef.current = null
        setPreparing(false)
      }
    }
  }

  function handleAudioError() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = ''
    setAudioUrl('')
    setVoiceError(true)
  }

  return (
    <div style={{ marginTop: 15, whiteSpace: 'normal' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          onClick={listen}
          disabled={preparing}
          style={{
            background: '#dfad69', color: '#172d3b',
            padding: '12px 16px', fontWeight: 800,
            display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44
          }}
        >
          <span aria-hidden="true">🔊</span>
          {preparing ? t.preparing : audioUrl ? t.replay : t.listen}
        </button>
        {audioUrl && (
          <button type="button" onClick={stopAudio} style={{ minHeight: 44 }}>
            <span aria-hidden="true">■</span> {t.stop}
          </button>
        )}
      </div>

      {audioUrl && (
        <>
          <audio
            ref={audioRef}
            src={audioUrl}
            controls
            autoPlay
            preload="auto"
            aria-label={t.listen}
            onError={handleAudioError}
            style={{ width: '100%', maxWidth: '100%', marginTop: 12 }}
          />
          <small style={{ display: 'block', color: '#a9c4d3' }}>{t.voiceReady}</small>
        </>
      )}
      {voiceError && <p role="alert" style={{ color: '#ffc0b5' }}>{t.voiceError}</p>}
    </div>
  )
}

function Assistant({ predictionId, lang }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const t = labels[lang] || labels.en

  async function askQuestion(event) {
    event.preventDefault()
    if (!question.trim() || loading) return

    setLoading(true)
    setAnswer('')
    setError(false)

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prediction_id: predictionId,
          question: question.trim(),
          lang
        })
      })
      if (!response.ok) throw new Error()
      const data = await response.json()
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error()
      setAnswer(data.answer)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="ai-assistant">
      <h2>🌾 {t.title}</h2>
      <p>{t.description}</p>

      <div className="suggested-questions">
        {t.questions.map(item => (
          <button key={item} type="button" disabled={loading} onClick={() => setQuestion(item)}>
            {item}
          </button>
        ))}
      </div>

      <form onSubmit={askQuestion}>
        <textarea
          value={question}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          maxLength={300}
          disabled={loading}
          onChange={e => setQuestion(e.target.value)}
        />
        <button type="submit" disabled={loading || !question.trim()}>
          {loading ? t.thinking : t.ask}
        </button>
      </form>

      {answer && (
        <div className="assistant-answer" aria-live="polite" style={{ whiteSpace: 'pre-wrap' }}>
          <p>{answer}</p>
          <AnswerAudio key={lang + answer} answer={answer} lang={lang} t={t} />
          <small>{t.disclaimer}</small>
        </div>
      )}

      {error && <p role="alert">{t.error}</p>}
    </section>
  )
}

export default Assistant
