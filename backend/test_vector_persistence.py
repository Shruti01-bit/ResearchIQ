
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.vector_store import VectorStore

# Sample document
sample_text = """
ResearchIQ is an AI-powered research assistant.
It uses RAG to retrieve relevant information.
FAISS stores and searches numerical embeddings.
""" * 10

# Step 1: Chunk the document
chunks = split_text_into_chunks(sample_text)

# Step 2: Generate embeddings
embeddings = generate_embeddings(chunks)

# Step 3: Create vector store
vector_store = VectorStore(dimension=384)

# Step 4: Store embeddings
vector_store.add_embeddings(embeddings, chunks)

# Step 5: Save data permanently
vector_store.save("storage")

print("Data saved successfully!")

# Step 6: Create a fresh vector store
new_store = VectorStore(dimension=384)

# Step 7: Load previously saved data
new_store.load("storage")

print("Data loaded successfully!")
print("Total vectors:", new_store.index.ntotal)
print("Total chunks:", len(new_store.chunks))

# Step 8: Search after loading
question = "How does RAG retrieve information?"

query_embedding = generate_embeddings([
    {"text": question}
])[0]

results = new_store.search(query_embedding, top_k=3)

print("\nSearch results after loading:")

for result in results:
    print(result["text"][:200])
    print("--------------------")
