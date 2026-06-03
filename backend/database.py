import chromadb  # pyrefly: ignore[missing-import]
from chromadb.utils import embedding_functions  # pyrefly: ignore[missing-import]

# Initialize ChromaDB client (saves permanently to a local folder)
client = chromadb.PersistentClient(path="./chroma_db")

# Use a lightweight sentence-transformer embedding model
embedding_func = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")

collection = client.get_or_create_collection(
    name="internal_policies",
    embedding_function=embedding_func
)

def add_documents_to_db(chunks, metadatas=None, ids=None):
    collection.add(
        documents=chunks,
        metadatas=metadatas,
        ids=ids
    )

def query_database(query_text, n_results=3):
    results = collection.query(
        query_texts=[query_text],
        n_results=1
    )
    return results

# Run this to test manually: python database.py
if __name__ == "__main__":
    print("Testing Vector DB...")
    add_documents_to_db(
        chunks=["Apples are red.", "Bank servers need AES-256 for data at rest."],
        metadatas=[{"source": "Doc A"}, {"source": "Doc B"}],
        ids=["id1", "id2"]
    )
    res = query_database("What are the security requirements?")
    print("Query Results (Should return Document B):", res["documents"])