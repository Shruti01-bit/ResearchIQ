
import faiss
import numpy as np
import os
import pickle


class VectorStore:

    def __init__(self, dimension=384):
        self.dimension = dimension
        self.index = faiss.IndexFlatL2(dimension)
        self.chunks = []

    def add_embeddings(self, embeddings, chunks):
        embeddings = np.array(embeddings).astype("float32")

        if embeddings.ndim != 2:
            raise ValueError("Embeddings must be a 2D array.")

        if embeddings.shape[1] != self.dimension:
            raise ValueError("Embedding dimensions do not match.")

        if len(embeddings) != len(chunks):
            raise ValueError("Embeddings and chunks count mismatch.")

        self.index.add(embeddings)
        self.chunks.extend(chunks)

    def search(
        self,
        query_embedding,
        top_k=5,
        document_id=None,
        max_distance=1.5
    ):

        if self.index.ntotal == 0:
            return []

        query_embedding = np.array(
            [query_embedding]
        ).astype("float32")

        if query_embedding.shape[1] != self.dimension:
            raise ValueError("Query embedding dimension does not match.")

        distances, indices = self.index.search(
            query_embedding,
            self.index.ntotal
        )

        results = []

        for distance, idx in zip(distances[0], indices[0]):

            if idx == -1:
                continue

            distance = float(distance)

            chunk = self.chunks[idx]

            # Apply document-specific filtering
            if document_id is not None:
                if chunk.get("document_id") != document_id:
                    continue

            # Restore distance filtering
            if distance > max_distance:
                continue

            result = chunk.copy()
            result["similarity_distance"] = distance

            results.append(result)

            if len(results) >= top_k:
                break

        return results

    def delete_document(self, document_id):

        remaining_indices = [
            i for i, chunk in enumerate(self.chunks)
            if chunk.get("document_id") != document_id
        ]

        if len(remaining_indices) == len(self.chunks):
            return False

        remaining_chunks = [
            self.chunks[i] for i in remaining_indices
        ]

        if remaining_indices:
            remaining_embeddings = np.array(
                [self.index.reconstruct(i) for i in remaining_indices],
                dtype="float32"
            )

            self.index = faiss.IndexFlatL2(self.dimension)
            self.index.add(remaining_embeddings)
        else:
            self.index = faiss.IndexFlatL2(self.dimension)

        self.chunks = remaining_chunks
        return True

    def save(self, folder_path="storage"):
        os.makedirs(folder_path, exist_ok=True)

        faiss.write_index(
            self.index,
            os.path.join(folder_path, "research_index.faiss")
        )

        with open(os.path.join(folder_path, "chunks.pkl"), "wb") as file:
            pickle.dump(self.chunks, file)

    def load(self, folder_path="storage"):
        index_path = os.path.join(folder_path, "research_index.faiss")
        chunks_path = os.path.join(folder_path, "chunks.pkl")

        if not os.path.exists(index_path):
            raise FileNotFoundError("FAISS index file not found.")

        if not os.path.exists(chunks_path):
            raise FileNotFoundError("Chunks file not found.")

        self.index = faiss.read_index(index_path)

        with open(chunks_path, "rb") as file:
            self.chunks = pickle.load(file)

        if self.index.ntotal != len(self.chunks):
            raise ValueError("FAISS index count does not match stored chunks.")
