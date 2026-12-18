import { useEffect, useState } from 'react'

const voiceLabels = {

  en: {
    play: "Listen to your protection plan",
    stop: "Stop audio",
    unavailable: "Audio is not available for this language on your device.",
    failed: "Unable to play audio."
  },

  hi: {
    play: "अपनी सुरक्षा योजना सुनें",
    stop: "ऑडियो बंद करें",
    unavailable: "इस डिवाइस पर इस भाषा की आवाज उपलब्ध नहीं है।",
    failed: "ऑडियो नहीं चल पाया।"
  },

  mr: {
    play: "आपली संरक्षण योजना ऐका",
    stop: "ऑडिओ थांबवा",
    unavailable: "या डिव्हाइसवर आवाज उपलब्ध नाही.",
    failed: "ऑडिओ चालवता आला नाही."
  }
}


function VoicePlayer({ text, lang, recommendations = [] }) {

  const [error, setError] = useState('')
  const t = voiceLabels[lang] || voiceLabels.en

  useEffect(() => {
    window.speechSynthesis?.getVoices()

    return () => {
      window.speechSynthesis?.cancel()
    }

  }, [text, lang])


  function getMarathiPlan() {

    const ids = recommendations.map(item => item.id)

    if (ids.includes("protect_nursery")) {
      return "nursery"
    }

    if (ids.includes("irrigation_check")) {
      return "irrigation"
    }

    if (ids.includes("consult_expert")) {
      return "elevated"
    }

    return "low"
  }


  function playAudio() {

    setError('')

    if (!window.speechSynthesis) {
      setError('unavailable')
      return
    }

    const synth = window.speechSynthesis

    synth.cancel()

    const voices = synth.getVoices()

    const matchingVoice = voices.find(
      (voice) => voice.lang.toLowerCase().startsWith(lang)
    )

    if (!matchingVoice) {
      setError('unavailable')
      return
    }

    const message = new SpeechSynthesisUtterance(text)

    message.voice = matchingVoice
    message.lang = matchingVoice.lang
    message.rate = 0.9
    message.pitch = 1

    message.onerror = (event) => {
      if (!['canceled', 'interrupted'].includes(event.error)) {
        setError('failed')
      }
    }

    synth.speak(message)
  }


  function stopAudio() {
    window.speechSynthesis?.cancel()
  }


  // Locally generated Marathi audio

  if (lang === 'mr') {

    const plan = getMarathiPlan()

    return (

      <div className="voice-player">

        <h3>🔊 {t.play}</h3>

        <audio
          key={plan}
          src={`/audio/mr/${plan}.mp3`}
          controls
          preload="none"
          aria-label={t.play}
          onError={() => setError('failed')}
        />

        {error && <p role="alert">{t[error]}</p>}

      </div>
    )
  }


  // Browser speech for English and Hindi

  return (

    <div className="voice-player">

      <button onClick={playAudio}>
        🔊 {t.play}
      </button>

      <button onClick={stopAudio}>
        {t.stop}
      </button>

      {error && <p role="alert">{t[error]}</p>}

    </div>
  )
}

export default VoicePlayer