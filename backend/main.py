from fastapi import FastAPI, UploadFile, File  # pyrefly: ignore[missing-import]
from fastapi.middleware.cors import CORSMiddleware  # pyrefly: ignore[missing-import]
from pydantic import BaseModel  # pyrefly: ignore[missing-import]
from llm import generate_report  # pyrefly: ignore[missing-import]
from ingest import extract_text_from_pdf, chunk_text  # pyrefly: ignore[missing-import]
from database import add_documents_to_db, query_database  # pyrefly: ignore[missing-import]
from rag_chain import create_rag_prompt  # pyrefly: ignore[missing-import]
import tempfile  # pyrefly: ignore[missing-import]
import os  # pyrefly: ignore[missing-import]
import re  # pyrefly: ignore[missing-import]
import uuid  # pyrefly: ignore[missing-import]

app = FastAPI()

# Allow frontend (localhost:3000) to call the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Keywords that signal compliance issues in the LLM report
_FLAG_PATTERNS = re.compile(
    r"non[\s-]?compli|violation|breach|gap identified|"
    r"fail(?:ure|ed|s to)|missing|inadequate|does not (?:comply|meet|satisfy)|"
    r"at risk|insufficient|not aligned|deficien|remediat|"
    r"action required|immediate attention|critical finding|high risk",
    re.IGNORECASE,
)


def detect_compliance_flags(report: str) -> dict:
    """
    Scan the LLM-generated compliance report for language that indicates
    compliance gaps or violations.  Returns a dict with:
      - action_required: a short summary string if flags were found, else None
      - compliance_status: one of COMPLIANT / NEEDS_REVIEW / NON_COMPLIANT
      - flag_count: number of distinct flag matches detected
    """
    if not report:
        return {"action_required": None, "compliance_status": "UNKNOWN", "flag_count": 0}

    matches = _FLAG_PATTERNS.findall(report)
    flag_count = len(matches)

    if flag_count == 0:
        return {
            "action_required": None,
            "compliance_status": "COMPLIANT",
            "flag_count": 0,
        }

    # Deduplicate and build a human-readable summary
    unique_flags = list(dict.fromkeys(m.strip().lower() for m in matches))
    summary = (
        f"{flag_count} compliance concern(s) detected — "
        f"keywords: {', '.join(unique_flags[:5])}"
    )
    status = "NON_COMPLIANT" if flag_count >= 3 else "NEEDS_REVIEW"

    return {
        "action_required": summary,
        "compliance_status": status,
        "flag_count": flag_count,
    }


class QueryRequest(BaseModel):
    query: str

@app.post("/audit")
def run_audit(request: QueryRequest):
    """Handle text-based compliance queries"""
    # Query the vector DB for relevant policy documents
    results = query_database(request.query)
    retrieved_docs = results.get("documents", [[]])[0]

    if retrieved_docs:
        # Use RAG: build prompt with retrieved context
        prompt = create_rag_prompt(retrieved_docs, request.query)
    else:
        # No docs in DB yet, just analyze the raw query
        prompt = f"Please analyze this regulation query: {request.query}"

    final_report = generate_report(prompt)
    flags = detect_compliance_flags(final_report)

    return {
        "status": "success",
        "query_received": request.query,
        "compliance_report": final_report,
        **flags,
    }

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Handle PDF file uploads: extract text, chunk, embed, and analyze"""
    try:
        # Save uploaded file temporarily
        suffix = os.path.splitext(file.filename or "upload.pdf")[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name

        # Extract text from PDF
        text = extract_text_from_pdf(tmp_path)

        # Clean up temp file
        os.unlink(tmp_path)

        if not text.strip():
            return {
                "status": "error",
                "message": "Could not extract any text from the uploaded PDF."
            }

        # Chunk the text
        chunks = chunk_text(text)

        # Store chunks in ChromaDB with unique IDs
        batch_id = uuid.uuid4().hex[:8]
        ids = [f"{batch_id}_chunk_{i}" for i in range(len(chunks))]
        metadatas = [{"source": file.filename, "chunk": i} for i in range(len(chunks))]
        add_documents_to_db(chunks, metadatas=metadatas, ids=ids)

        # Run compliance analysis on the full document
        analysis_query = f"Analyze the compliance posture of this document: {file.filename}"
        retrieved = query_database(analysis_query)
        retrieved_docs = retrieved.get("documents", [[]])[0]
        prompt = create_rag_prompt(retrieved_docs, analysis_query)
        report = generate_report(prompt)
        flags = detect_compliance_flags(report)

        return {
            "status": "success",
            "query_received": f"File upload: {file.filename}",
            "compliance_report": report,
            "chunks_stored": len(chunks),
            "document_name": file.filename,
            **flags,
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"Error processing file: {str(e)}"
        }