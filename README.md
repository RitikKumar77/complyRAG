# 🛡️ ComplyRAG — Enterprise Compliance RAG Engine

> **AI-powered regulatory compliance auditor** that uses Retrieval-Augmented Generation (RAG) to analyze internal policies against regulatory requirements and generate structured compliance reports.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Quick Deploy](#quick-deploy)
- [API Reference](#api-reference)
- [Design Decisions](#design-decisions)
- [Future Roadmap](#future-roadmap)

---

## 🧠 Overview

ComplyRAG is an enterprise-grade compliance engine that allows organizations to:

- **Upload internal policy documents** (PDF) and store them as vector embeddings
- **Query policies** using natural language against new regulatory requirements
- **Auto-generate compliance reports** identifying gaps, status, and required actions
- **Visualize the full RAG pipeline** through a real-time dashboard

### The Problem It Solves

Enterprises struggle to manually compare hundreds of internal policies against constantly changing regulations. ComplyRAG automates this by:

1. Ingesting policy documents → extracting and chunking text
2. Storing chunks as semantic embeddings in a vector database
3. When a new regulation is queried, retrieving the most relevant policy chunks
4. Feeding those chunks + the query to an LLM to produce a structured compliance gap analysis

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)                      │
│                        localhost:3000                                │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────────┐  │
│  │ File Upload   │  │ Text Query   │  │ Pipeline Status Tracker   │  │
│  │ (PDF/DOCX)    │  │ (Raw Text)   │  │ (6-Phase Visual)          │  │
│  └──────┬───────┘  └──────┬───────┘  └───────────────────────────┘  │
│         │                 │                                          │
└─────────┼─────────────────┼──────────────────────────────────────────┘
          │ POST /upload    │ POST /audit
          │ (FormData)      │ (JSON)
          ▼                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (FastAPI + Uvicorn)                       │
│                    localhost:8000                                    │
│                                                                     │
│  ┌─────────────┐   ┌──────────────┐   ┌──────────────────────────┐  │
│  │  ingest.py   │   │ database.py  │   │      rag_chain.py        │  │
│  │  ─────────   │   │ ──────────── │   │  ──────────────────────  │  │
│  │  PyMuPDF     │──▶│  ChromaDB    │──▶│  Prompt Builder          │  │
│  │  Text Split  │   │  MiniLM-L6   │   │  Context + Query → LLM   │  │
│  └─────────────┘   └──────────────┘   └───────────┬──────────────┘  │
│                                                    │                 │
│                                          ┌─────────▼──────────┐     │
│                                          │      llm.py        │     │
│                                          │  ────────────────  │     │
│                                          │  Groq API          │     │
│                                          │  Llama-3.3-70B     │     │
│                                          └────────────────────┘     │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 6-Phase RAG Pipeline

| Phase | Component | What It Does |
|-------|-----------|-------------|
| **Phase 1** | `ingest.py` — PyMuPDF | Extracts raw text from uploaded PDF documents |
| **Phase 2** | `ingest.py` — LangChain TextSplitter | Chunks text into 1000-char segments with 200-char overlap |
| **Phase 3** | `database.py` — ChromaDB + MiniLM | Converts chunks into 384-dim vector embeddings and stores them |
| **Phase 4** | `rag_chain.py` — Prompt Builder | Retrieves relevant chunks and builds a structured compliance prompt |
| **Phase 5** | `llm.py` — Groq / Llama-3.3-70B | Generates the compliance report using retrieved context |
| **Phase 6** | `main.py` + `App.tsx` — FastAPI + React | Serves API and renders the interactive dashboard |

---

## ⚙️ Tech Stack

### Backend (Python)

| Technology | Purpose | Why This Choice |
|-----------|---------|-----------------|
| **FastAPI** | REST API framework | Async support, auto-docs (Swagger), type validation via Pydantic |
| **Groq API** | LLM inference | Ultra-fast inference (~10x faster than OpenAI) for Llama-3.3-70B |
| **Llama-3.3-70B** | Language model | Open-source, strong reasoning for compliance analysis, cost-free via Groq |
| **ChromaDB** | Vector database | Lightweight, local-first, no cloud dependency, persistent storage |
| **all-MiniLM-L6-v2** | Embedding model | 384-dim embeddings, fast, great accuracy-to-size ratio |
| **PyMuPDF (fitz)** | PDF extraction | Fast, reliable text extraction from PDFs |
| **LangChain TextSplitters** | Text chunking | Smart recursive splitting with configurable overlap |
| **python-dotenv** | Config management | Secure API key handling via `.env` file |
| **Uvicorn** | ASGI server | High-performance async server with hot-reload |

### Frontend (TypeScript/React)

| Technology | Purpose | Why This Choice |
|-----------|---------|-----------------|
| **React 19** | UI framework | Component-based, reactive state management |
| **Vite** | Build tool | Instant HMR, fast dev server |
| **TailwindCSS 4** | Styling | Utility-first CSS, dark mode, rapid prototyping |
| **Lucide React** | Icons | Lightweight, tree-shakeable icon library |
| **TypeScript** | Type safety | Catches bugs at compile time |

---

## 📁 Project Structure

```
enterprise-compliance-rag-engine/
│
├── .gitignore                  # Protects API keys, venv, cache
│
├── backend/
│   ├── .env                    # GROQ_API_KEY (never commit this!)
│   ├── main.py                 # FastAPI app — /audit and /upload endpoints
│   ├── ingest.py               # PDF text extraction + chunking
│   ├── database.py             # ChromaDB vector store operations
│   ├── rag_chain.py            # RAG prompt builder
│   ├── llm.py                  # Groq/Llama LLM integration
│   ├── chroma_db/              # Persistent vector database storage
│   └── venv/                   # Python virtual environment
│
└── Frontend/
    ├── src/
    │   ├── App.tsx             # Main dashboard UI (467 lines)
    │   ├── main.tsx            # React entry point
    │   └── index.css           # Global styles
    ├── package.json            # Node dependencies
    ├── vite.config.ts          # Vite configuration
    └── tsconfig.json           # TypeScript config
```

---

## 🔄 How It Works

### Mode 1: Text Query (RAW TEXT)

```
User types: "Does the bank use AES-256 encryption?"
     │
     ▼
POST /audit  →  query_database()  →  ChromaDB semantic search
                                          │
                                          ▼
                                   create_rag_prompt()
                                   (retrieved docs + user query)
                                          │
                                          ▼
                                   generate_report()
                                   (Groq API → Llama-3.3-70B)
                                          │
                                          ▼
                                   JSON response with compliance report
```

### Mode 2: File Upload (PDF)

```
User uploads: internal_policy.pdf
     │
     ▼
POST /upload  →  extract_text_from_pdf()  →  Raw text
                                                │
                                                ▼
                                         chunk_text()
                                         (1000 chars, 200 overlap)
                                                │
                                                ▼
                                         add_documents_to_db()
                                         (ChromaDB + MiniLM embeddings)
                                                │
                                                ▼
                                         query_database() → rag_chain → LLM
                                                │
                                                ▼
                                         Compliance report + chunks_stored count
```

---

## 🚀 Quick Deploy

### Prerequisites

- **Python 3.10+** installed
- **Node.js 18+** installed
- **Groq API key** from [console.groq.com/keys](https://console.groq.com/keys)

### Step 1: Clone the repo

```bash
git clone https://github.com/your-username/enterprise-compliance-rag-engine.git
cd enterprise-compliance-rag-engine
```

### Step 2: Backend Setup

```powershell
cd backend

# Create virtual environment
python -m venv venv

# Activate it (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install fastapi uvicorn python-dotenv groq chromadb sentence-transformers pymupdf langchain-text-splitters python-multipart

# Create .env file with your Groq API key
echo "GROQ_API_KEY=gsk_your_key_here" > .env

# Start the backend server
uvicorn main:app --reload
```

Backend will be live at **http://127.0.0.1:8000**
- Swagger docs at: http://127.0.0.1:8000/docs

### Step 3: Frontend Setup

```powershell
# Open a NEW terminal
cd Frontend

# Install dependencies
npm install

# Start the frontend dev server
npm run dev
```

Frontend will be live at **http://localhost:3000**

### Step 4: Use the App

1. Open **http://localhost:3000** in your browser
2. **Upload a PDF** (internal policy document) via the File Upload tab
3. Switch to **Raw Text** and query: *"Does the company comply with GDPR data encryption requirements?"*
4. View the structured compliance report!

---

## 📡 API Reference

### `POST /audit` — Text-Based Compliance Query

**Request:**
```json
{
  "query": "Does the bank use AES-256 encryption for data at rest?"
}
```

**Response:**
```json
{
  "status": "success",
  "query_received": "Does the bank use AES-256 encryption for data at rest?",
  "compliance_report": "**STATUS**: Full compliance...\n**FINDINGS**: No gaps...\n**ACTION REQUIRED**: None..."
}
```

### `POST /upload` — PDF File Upload + Analysis

**Request:** `multipart/form-data` with `file` field containing a PDF

**Response:**
```json
{
  "status": "success",
  "query_received": "File upload: policy.pdf",
  "compliance_report": "...",
  "chunks_stored": 12,
  "document_name": "policy.pdf"
}
```

---

## 🎯 Design Decisions

### Why Groq + Llama-3.3-70B (not OpenAI)?
- **Free tier** — no API costs during development
- **Blazing fast** — Groq's LPU delivers ~10x faster inference than GPT-4
- **Open source** — Llama-3.3-70B is commercially usable, no vendor lock-in

### Why ChromaDB (not Pinecone/Weaviate)?
- **Local-first** — zero cloud setup, data stays on your machine
- **Persistent storage** — survives server restarts via `PersistentClient`
- **Lightweight** — no Docker, no separate process, just `pip install`

### Why all-MiniLM-L6-v2 (not OpenAI embeddings)?
- **Free** — runs locally, no API calls needed
- **Fast** — 384-dim vectors are efficient for storage and search
- **Good enough** — excellent accuracy-to-size ratio for document retrieval

### Why FastAPI (not Flask/Django)?
- **Async file uploads** — native support for `UploadFile`
- **Auto-generated docs** — Swagger UI at `/docs` for free
- **Type validation** — Pydantic models catch bad requests automatically

### Why separate `/audit` and `/upload` endpoints?
- **Separation of concerns** — text queries are lightweight; file uploads need ingestion pipeline
- **Different content types** — JSON vs. multipart/form-data
- **Scalability** — can add rate limiting or auth to uploads independently

---

## 🛣️ Future Roadmap

- [ ] **Multi-format support** — DOCX, TXT, and scanned PDF (OCR) ingestion
- [ ] **Batch document upload** — upload multiple policies at once
- [ ] **Compliance scoring** — numerical risk scores per document
- [ ] **Audit history** — persistent log of all queries and reports
- [ ] **Authentication** — role-based access for compliance teams
- [ ] **Export reports** — PDF/CSV export of compliance findings
- [ ] **Cloud deployment** — Docker + Railway/Render one-click deploy
- [ ] **Multi-LLM support** — swap between Groq, OpenAI, Anthropic

---

## 📄 License

This project is for educational and internal enterprise use.

---

<p align="center">
  Built with ❤️ using RAG, ChromaDB, Groq, and React
</p>
