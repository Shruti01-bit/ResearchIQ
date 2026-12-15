
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.vector_store import VectorStore

# Sample research document
sample_text = """
ResearchIQ is an AI-powered research assistant.
It helps users analyze documents and websites.
It uses Retrieval Augmented Generation (RAG).
RAG retrieves relevant information before generating answers.
FAISS is used for similarity search.
""" * 20

# Step 1: Split text into chunks
chunks = split_text_into_chunks(sample_text)

print("Total chunks:", len(chunks))

# Step 2: Generate embeddings
embeddings = generate_embeddings(chunks)

print("Embedding shape:", embeddings.shape)

# Step 3: Create FAISS vector store
vector_store = VectorStore(dimension=384)

# Step 4: Store embeddings
vector_store.add_embeddings(embeddings, chunks)

print("Embeddings stored successfully!")

# Step 5: Search for relevant information
question = "What is RAG and how does it work?"

query_embedding = generate_embeddings([
    {"text": question}
])[0]

results = vector_store.search(query_embedding, top_k=3)

print("\nRelevant search results:")

for result in results:
    print("\n", result["text"])
