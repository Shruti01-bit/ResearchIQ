
import logging
from pathlib import Path

from app.services.vector_store import VectorStore


# Find the backend directory
BASE_DIR = Path(__file__).resolve().parents[2]

# Storage directory
STORAGE_DIR = BASE_DIR / "storage"

# Initialize one shared vector store
vector_store = VectorStore(dimension=384)


def load_vector_store():
    """
    Load previously saved FAISS data when available.
    """

    index_path = STORAGE_DIR / "research_index.faiss"
    chunks_path = STORAGE_DIR / "chunks.pkl"

    if index_path.exists() and chunks_path.exists():

        vector_store.load(str(STORAGE_DIR))

        logging.info(
            "FAISS data loaded. Total vectors: %s",
            vector_store.index.ntotal
        )

    else:
        logging.info(
            "No existing FAISS data found. Starting with an empty vector store."
        )


def save_vector_store():
    """
    Save FAISS index and document chunks.
    """

    vector_store.save(str(STORAGE_DIR))

    logging.info(
        "FAISS data saved. Total vectors: %s",
        vector_store.index.ntotal
    )


# Load existing data when this module is imported
load_vector_store()
