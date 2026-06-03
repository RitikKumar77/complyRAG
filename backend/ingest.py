import fitz  # PyMuPDF  # pyrefly: ignore[missing-import]
# New way
from langchain_text_splitters import RecursiveCharacterTextSplitter  # pyrefly: ignore[missing-import]

def extract_text_from_pdf(file_path):
    doc = fitz.open(file_path)
    text = ""
    for page in doc:
        text += page.get_text()
    return text

def chunk_text(text, chunk_size=1000, chunk_overlap=200):
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap
    )
    chunks = text_splitter.split_text(text)
    return chunks

# Run this to test manually: python ingest.py
if __name__ == "__main__":
    print("Testing Ingestion...")
    # sample_text = extract_text_from_pdf("your_policy.pdf")
    # chunks = chunk_text(sample_text)
    # print(f"Extracted and split into {len(chunks)} chunks.")