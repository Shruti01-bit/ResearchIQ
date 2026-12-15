
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.services.embedding_service import generate_embeddings
from app.services.llm_service import generate_answer
from app.services.vector_manager import vector_store

router = APIRouter()


class QuestionRequest(BaseModel):
    question: str
    document_id: Optional[str] = None


@router.post("/ask")
def ask_question(request: QuestionRequest):

    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    if vector_store.index.ntotal == 0:
        raise HTTPException(
            status_code=404,
            detail="No documents have been indexed yet"
        )

    try:
        query_embedding = generate_embeddings([
            {"text": request.question}
        ])[0]

        results = vector_store.search(
            query_embedding,
            top_k=3,
            document_id=request.document_id
        )

        if not results:
            raise HTTPException(
                status_code=404,
                detail="No relevant information found for this document"
            )

        # Give every retrieved chunk a source number
        context_parts = []

        for index, chunk in enumerate(results, start=1):
            context_parts.append(
                f"[Source {index}]\n"
                f"Filename: {chunk.get('filename', 'Unknown')}\n"
                f"Content: {chunk['text']}"
            )

        context = "\n\n".join(context_parts)

        answer = generate_answer(
            request.question,
            context
        )

        sources = []

        for index, chunk in enumerate(results, start=1):
            sources.append({
                "source_number": index,
                "document_id": chunk.get("document_id"),
                "filename": chunk.get("filename", "Unknown"),
                "source": chunk.get("source", "Unknown"),
                "chunk_id": chunk.get("chunk_id"),
                "url": chunk.get("url"),
                "similarity_distance": chunk.get(
                    "similarity_distance"
                ),
                "content": chunk.get("text")
            })

        return {
            "question": request.question,
            "document_id": request.document_id,
            "answer": answer,
            "sources": sources,
            "retrieved_chunks": results
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating answer: {str(e)}"
        )
