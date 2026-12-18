import { useState } from 'react'

const labels = {

  en: {
    title: "Ask Pala Pehra",
    description: "Ask about your frost forecast and crop protection plan.",
    placeholder: "Ask your question...",
    ask: "Ask Assistant",
    thinking: "Analyzing your question...",
    error: "Assistant is temporarily unavailable. Your protection plan is still available.",
    disclaimer: "AI-generated explanation. Follow local agricultural guidance.",
    questions: [
      "Why is my crop at risk tonight?",
      "What precautions should I consider?",
      "Which hour is most concerning?"
    ]
  },

  hi: {
    title: "पाला पहरा से पूछें",
    description: "अपने मौसम के अनुमान और फसल सुरक्षा योजना के बारे में पूछें।",
    placeholder: "अपना सवाल पूछें...",
    ask: "सवाल पूछें",
    thinking: "आपके सवाल का विश्लेषण जारी है...",
    error: "सहायक अभी उपलब्ध नहीं है। आपकी सुरक्षा योजना उपलब्ध है।",
    disclaimer: "AI द्वारा तैयार जानकारी। स्थानीय कृषि सलाह का पालन करें।",
    questions: [
      "आज रात मेरी फसल को खतरा क्यों है?",
      "मुझे क्या सावधानियां रखनी चाहिए?",
      "कौन सा समय सबसे चिंताजनक है?"
    ]
  },

  mr: {
    title: "पाला पहराला विचारा",
    description: "हवामानाचा अंदाज आणि पीक संरक्षण योजनेबद्दल विचारा.",
    placeholder: "आपला प्रश्न विचारा...",
    ask: "प्रश्न विचारा",
    thinking: "आपल्या प्रश्नाचे विश्लेषण सुरू आहे...",
    error: "सहाय्यक सध्या उपलब्ध नाही. आपली संरक्षण योजना उपलब्ध आहे.",
    disclaimer: "AI द्वारे तयार केलेली माहिती. स्थानिक कृषी सल्ल्याचे पालन करा.",
    questions: [
      "आज रात्री माझ्या पिकाला धोका का आहे?",
      "मी कोणती काळजी घ्यावी?",
      "कोणत्या वेळी सर्वाधिक धोका आहे?"
    ]
  }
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

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          prediction_id: predictionId,
          question: question.trim(),
          lang: lang
        })
      })

      if (!response.ok) {
        throw new Error()
      }

      const data = await response.json()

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


      {/* Suggested questions */}

      <div className="suggested-questions">

        {t.questions.map((item) => (

          <button
            key={item}
            type="button"
            disabled={loading}
            onClick={() => setQuestion(item)}
          >
            {item}
          </button>

        ))}

      </div>


      {/* Question input */}

      <form onSubmit={askQuestion}>

        <textarea
          value={question}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          maxLength={300}
          disabled={loading}
          onChange={(e) => setQuestion(e.target.value)}
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
        >
          {loading ? t.thinking : t.ask}
        </button>

      </form>


      {/* Assistant answer */}

      {answer && (

        <div
          className="assistant-answer"
          aria-live="polite"
          style={{ whiteSpace: 'pre-wrap' }}
        >

          <p>{answer}</p>

          <small>{t.disclaimer}</small>

        </div>

      )}

      {error && (
        <p role="alert">{t.error}</p>
      )}

    </section>

  )
}

export default Assistant