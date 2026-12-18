
import pickle
import numpy as np
import faiss
from pathlib import Path

from app.services.embedding_service import generate_embeddings

BASE_DIR = Path(__file__).resolve().parent
BACKUP_DIR = BASE_DIR / "storage_backup"
OUTPUT_DIR = BASE_DIR / "storage_new"

# Load existing chunks
with open(BACKUP_DIR / "chunks.pkl", "rb") as f:
    chunks = pickle.load(f)

# Keep only chunks with valid document metadata
valid_chunks = [
    chunk for chunk in chunks
    if chunk.get("document_id")
]

print("Valid chunks:", len(valid_chunks))

# Generate fresh FastEmbed embeddings
embeddings = generate_embeddings(valid_chunks)

# Build a new FAISS index
index = faiss.IndexFlatL2(384)
index.add(np.asarray(embeddings, dtype="float32"))

# Save rebuilt index and chunks
OUTPUT_DIR.mkdir(exist_ok=True)

faiss.write_index(index, str(OUTPUT_DIR / "research_index.faiss"))

with open(OUTPUT_DIR / "chunks.pkl", "wb") as f:
    pickle.dump(valid_chunks, f)

print("Rebuild completed!")
print("Total vectors:", index.ntotal)
