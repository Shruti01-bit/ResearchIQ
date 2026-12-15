
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, HttpUrl
import uuid

from app.services.website_service import extract_website_text
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.vector_manager import vector_store, save_vector_store

router = APIRouter()


class WebsiteRequest(BaseModel):
    url: HttpUrl


@router.post("/scrape")
def scrape_website(request: WebsiteRequest):

    url = str(request.url)

    try:
        # Extract website content
        extracted_text = extract_website_text(url)

        if not extracted_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable content found on website"
            )

        # Split website content into chunks
        chunks = split_text_into_chunks(extracted_text)

        if not chunks:
            raise HTTPException(
                status_code=422,
                detail="Unable to create chunks from website content"
            )

        # Generate unique document ID
        document_id = str(uuid.uuid4())

        # Add document metadata to every chunk
        for chunk in chunks:
            chunk["document_id"] = document_id
            chunk["filename"] = url
            chunk["source"] = "website"
            chunk["url"] = url

        # Generate embeddings
        embeddings = generate_embeddings(chunks)

        # Store in FAISS
        vector_store.add_embeddings(embeddings, chunks)

        # Save vector store
        save_vector_store()

        return {
            "document_id": document_id,
            "url": url,
            "message": "Website scraped and indexed successfully",
            "character_count": len(extracted_text),
            "total_chunks": len(chunks),
            "total_vectors": vector_store.index.ntotal
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Website processing failed: {str(e)}"
        )
