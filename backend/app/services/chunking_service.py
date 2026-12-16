
def split_text_into_chunks(text: str, chunk_size: int = 1000, overlap: int = 200):
    """
    Split extracted text into smaller overlapping chunks.
    """

    if not text or not text.strip():
        return []

    if overlap >= chunk_size:
        raise ValueError("Overlap must be smaller than chunk size.")

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))

        # Avoid cutting a word in half
        if end < len(text):
            last_space = text.rfind(" ", start, end)
            if last_space > start:
                end = last_space

        chunk = text[start:end].strip()

        if chunk:
            chunks.append({
                "chunk_id": len(chunks),
                "text": chunk
            })

        if end >= len(text):
            break

        start = end - overlap

    return chunks
#Splits extracted PDF or website text into chunks of approximately 1,000 characters.
#Keeps 200 characters overlapping between consecutive chunks.
#Assigns a unique ID to each chunk.