
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings

sample_text = """
ResearchIQ is an AI-powered research assistant.
It helps users analyze documents and websites.
It uses RAG to retrieve relevant information.
""" * 50

# Step 1: Generate chunks
chunks = split_text_into_chunks(sample_text)

print("Total chunks:", len(chunks))

# Step 2: Generate embeddings
embeddings = generate_embeddings(chunks)

print("Embedding shape:", embeddings.shape)
print("First embedding:", embeddings[0][:10])
