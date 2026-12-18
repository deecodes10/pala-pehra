IMD_SOURCE = (
    "https://mausam.imd.gov.in/mumbai/mcdata/eng_cwave.pdf"
)

IMD_AGROMET = (
    "https://mausam.imd.gov.in/backend/assets/"
    "aiwfb_pdf/8543945b6dcd6f7e42efa572d58a09f1.pdf"
)


def get_recommendations(risk, crop, stage):

    recommendations = [
        {
            "id": "monitor",
            "phase": "before",
            "source": "https://mausam.imd.gov.in"
        }
    ]

    if risk in ["MODERATE", "HIGH"]:

        recommendations.append({
            "id": "consult_expert",
            "phase": "before",
            "source": IMD_SOURCE
        })

        recommendations.append({
            "id": "prepare",
            "phase": "before",
            "source": IMD_AGROMET
        })

        if crop == "tomato" and stage == "seedling":

            recommendations.append({
                "id": "protect_nursery",
                "phase": "before",
                "source": IMD_AGROMET
            })

        if crop in ["potato", "mustard", "wheat", "peas"]:

            recommendations.append({
                "id": "irrigation_check",
                "phase": "before",
                "source": IMD_SOURCE
            })

    recommendations.append({
        "id": "inspect",
        "phase": "morning",
        "source": None
    })

    return recommendations