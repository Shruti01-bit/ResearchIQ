
from groq import Groq
from app.config import GROQ_API_KEY

client = Groq(api_key=GROQ_API_KEY)


def generate_answer(question: str, context: str):

    prompt = f"""
You are ResearchIQ, an AI research assistant.

Answer the user's question using ONLY the provided sources.

STRICT RULES:
1. Do not use outside knowledge.
2. Never invent facts or references.
3. If the sources do not contain the answer, say:
   "The available documents do not contain enough information to answer this question."
4. Cite factual statements using source labels like [Source 1].
5. Keep the answer clear, structured, and concise.
6. If sources disagree, explain the disagreement.

AVAILABLE SOURCES:

{context}

USER QUESTION:
{question}

Write your answer with relevant source citations.
"""

    response = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": "You are a factual, source-grounded research assistant."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.1
    )

    return response.choices[0].message.content
