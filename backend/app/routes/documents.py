
from fastapi import APIRouter, UploadFile, File, HTTPException
import tempfile
import os
import uuid
import hashlib

from app.services.pdf_service import extract_text_from_pdf
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.vector_manager import vector_store, save_vector_store

router = APIRouter()


@router.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as temp_file:
            temp_path = temp_file.name
            content = await file.read()
            temp_file.write(content)

        if not content:
            raise HTTPException(status_code=400, detail="Uploaded PDF is empty")

        file_hash = hashlib.sha256(content).hexdigest()

        for chunk in vector_store.chunks:
            if chunk.get("file_hash") == file_hash:
                raise HTTPException(status_code=409, detail="This PDF has already been uploaded.")

        extracted_text = extract_text_from_pdf(temp_path)

        if not extracted_text.strip():
            raise HTTPException(status_code=422, detail="No readable text found in PDF")

        chunks = split_text_into_chunks(extracted_text)

        if not chunks:
            raise HTTPException(status_code=422, detail="Unable to create chunks from PDF")

        document_id = str(uuid.uuid4())

        for chunk in chunks:
            chunk["document_id"] = document_id
            chunk["filename"] = file.filename
            chunk["source"] = "pdf"
            chunk["file_hash"] = file_hash

        embeddings = generate_embeddings(chunks)
        vector_store.add_embeddings(embeddings, chunks)
        save_vector_store()

        return {
            "document_id": document_id,
            "filename": file.filename,
            "message": "PDF uploaded and indexed successfully",
            "character_count": len(extracted_text),
            "total_chunks": len(chunks),
            "total_vectors": vector_store.index.ntotal
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF processing failed: {str(e)}")
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


@router.get("/list")
def list_documents():

    documents = {}

    for chunk in vector_store.chunks:
        document_id = chunk.get("document_id")

        if not document_id:
            continue

        if document_id not in documents:
            documents[document_id] = {
                "document_id": document_id,
                "filename": chunk.get("filename", "Unknown"),
                "source": chunk.get("source", "Unknown"),
                "url": chunk.get("url"),
                "total_chunks": 0
            }

        documents[document_id]["total_chunks"] += 1

    return {
        "total_documents": len(documents),
        "documents": list(documents.values())
    }


@router.delete("/{document_id}")
def delete_document(document_id: str):

    try:
        deleted = vector_store.delete_document(document_id)

        if not deleted:
            raise HTTPException(status_code=404, detail="Document not found")

        save_vector_store()

        return {
            "message": "Document deleted successfully",
            "document_id": document_id,
            "remaining_vectors": vector_store.index.ntotal
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Document deletion failed: {str(e)}")
