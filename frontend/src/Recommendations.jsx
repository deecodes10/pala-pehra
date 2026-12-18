import VoicePlayer from './VoicePlayer'

const advice = {

  en: {
    title: "Your Frost Protection Plan",
    before: "Before nightfall",
    morning: "Tomorrow morning",
    monitor: "Check the updated local weather forecast before sunset.",
    consult_expert: "Speak to your local agricultural officer about suitable frost protection for your crop.",
    prepare: "Keep suitable crop protection materials ready before temperatures fall. Prioritize vulnerable plants.",
    protect_nursery: "If your seedlings are in a vegetable nursery, use suitable protective covers or straw where recommended.",
    irrigation_check: "Check with a local agricultural expert whether light evening irrigation is appropriate for your crop and soil conditions.",
    inspect: "Inspect your crops for visible frost or signs of damage and record your observations.",
    source: "Official source",
    disclaimer: "Follow local agricultural guidance. This forecast is an estimate, not a guarantee of crop safety."
  },

  hi: {
    title: "आपकी पाला सुरक्षा योजना",
    before: "रात होने से पहले",
    morning: "कल सुबह",
    monitor: "सूर्यास्त से पहले स्थानीय मौसम का नया पूर्वानुमान देखें।",
    consult_expert: "अपनी फसल को पाले से बचाने के लिए स्थानीय कृषि अधिकारी की सलाह लें।",
    prepare: "तापमान गिरने से पहले फसल की सुरक्षा के लिए उपयुक्त सामग्री तैयार रखें। संवेदनशील पौधों को प्राथमिकता दें।",
    protect_nursery: "यदि पौधे सब्जियों की नर्सरी में हैं, तो सलाह के अनुसार उपयुक्त आवरण या पुआल का उपयोग करें।",
    irrigation_check: "कृषि विशेषज्ञ से पूछें कि शाम की हल्की सिंचाई आपकी फसल और मिट्टी के लिए उचित है या नहीं।",
    inspect: "फसल पर पाले या नुकसान के निशान देखें और अपनी जानकारी दर्ज करें।",
    source: "आधिकारिक स्रोत",
    disclaimer: "स्थानीय कृषि सलाह का पालन करें। यह अनुमान है, फसल की सुरक्षा की गारंटी नहीं।"
  },

  mr: {
    title: "आपली दंव संरक्षण योजना",
    before: "रात्र होण्यापूर्वी",
    morning: "उद्या सकाळी",
    monitor: "सूर्यास्तापूर्वी स्थानिक हवामानाचा नवीन अंदाज तपासा.",
    consult_expert: "पिकाचे दंवापासून संरक्षण करण्यासाठी स्थानिक कृषी अधिकाऱ्यांचा सल्ला घ्या.",
    prepare: "तापमान कमी होण्यापूर्वी पिकाच्या संरक्षणासाठी योग्य साहित्य तयार ठेवा. संवेदनशील रोपांना प्राधान्य द्या.",
    protect_nursery: "रोपे भाजीपाल्याच्या रोपवाटिकेत असल्यास सल्ल्यानुसार योग्य आच्छादन किंवा पेंढा वापरा.",
    irrigation_check: "संध्याकाळचे हलके सिंचन आपल्या पिकासाठी आणि जमिनीसाठी योग्य आहे का, याबाबत कृषी तज्ज्ञांचा सल्ला घ्या.",
    inspect: "पिकावर दंव किंवा नुकसानाची चिन्हे तपासा आणि निरीक्षणांची नोंद करा.",
    source: "अधिकृत स्रोत",
    disclaimer: "स्थानिक कृषी सल्ल्याचे पालन करा. हा अंदाज आहे, पिकाच्या सुरक्षिततेची हमी नाही."
  }
}


function Recommendations({ recommendations, lang }) {

  const t = advice[lang] || advice.en

  if (!recommendations?.length) {
    return null
  }

  const phases = ["before", "morning"]

  const voiceText = [
    t.title,

    ...phases.flatMap((phase) => {

      const items = recommendations.filter(
        (item) => item.phase === phase
      )

      if (!items.length) return []

      return [
        t[phase],
        ...items.map((item) => t[item.id])
      ]
    }),

    t.disclaimer

  ].filter(Boolean).join('. ')


  return (

    <section className="recommendations">

      <h2>🌱 {t.title}</h2>

      {phases.map((phase) => {

        const items = recommendations.filter(
          (item) => item.phase === phase
        )

        if (items.length === 0) return null

        return (

          <div className="protection-phase" key={phase}>

            <h3>
              {phase === "before" ? "🌙" : "☀️"}
              {' '}{t[phase]}
            </h3>

            <ol>

              {items.map((item) => (

                <li
                  key={item.id}
                  className="recommendation-card"
                >

                  <p>{t[item.id]}</p>

                  {item.source && (
                    <a
                      href={item.source}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t.source} ↗
                    </a>
                  )}

                </li>

              ))}

            </ol>

          </div>
        )
      })}

     <VoicePlayer
  lang={lang}
  text={voiceText}
  recommendations={recommendations}
/>

      <small>{t.disclaimer}</small>

    </section>

  )
}

export default Recommendations