
import numpy as np
from fastembed import TextEmbedding

# Load a lightweight embedding model
model = TextEmbedding(
    model_name="sentence-transformers/all-MiniLM-L6-v2",
    threads=1
)


def generate_embeddings(chunks):
    texts = [chunk["text"] for chunk in chunks]

    if not texts:
        return np.empty((0, 384), dtype="float32")

    embeddings = list(model.embed(texts, batch_size=8))

    return np.asarray(embeddings, dtype="float32")
