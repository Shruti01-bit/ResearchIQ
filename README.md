# ResearchIQ 

**Your personal AI research assistant.** Upload a PDF or drop in a website link, then just ask questions about it, no more scrolling through 100 pages to find one answer.

<p align="center">
  <img src="docs/dashboard.png" alt="ResearchIQ dashboard" width="100%">
</p>

## Why I built this

I wanted a simple way to "talk" to long documents and web pages. Instead of reading everything, you ask something like *"What are Python decorators?"* and ResearchIQ finds the most relevant parts of your content and uses an LLM to write a clear answer based on them.

Under the hood, it's a Retrieval-Augmented Generation (RAG) app, and building it taught me a lot about embeddings, vector search, and deploying AI apps on tight resources.

## Try it out

- 🌐 **App:** `<your-vercel-url>`
- ⚙️ **API:** https://researchiq-8pmu.onrender.com
- 📖 **API docs:** https://researchiq-8pmu.onrender.com/docs

The backend is on Render's free tier, so the first request after a quiet period can take a little while to wake up.

## What it can do

- Upload PDFs and index them
- Add public websites and pull out their readable text
- Ask questions across everything, or just one document
- Get answers with source info so you can see where they came from
- Search, filter and delete documents in your library
- Keep a recent research history in your browser

## Built with

| Part | Tools |
|------|-------|
| Frontend | React, Vite, JavaScript, CSS, Lucide React |
| Backend | Python 3.12, FastAPI, Pydantic |
| AI / RAG | FastEmbed (`all-MiniLM-L6-v2`), FAISS, Groq API (`openai/gpt-oss-120b`) |
| Extraction | PyMuPDF, Requests, BeautifulSoup |
| Storage | FAISS index + Pickle for chunks and metadata |
| Hosting | Vercel (frontend), Render (backend) |

## How it works

**Adding content**
1. You upload a PDF or paste a URL.
2. The backend extracts the text (PyMuPDF for PDFs, BeautifulSoup for websites).
3. The text is split into smaller chunks.
4. Each chunk is turned into a 384-dimensional embedding with FastEmbed.
5. Embeddings go into a FAISS index, and the chunk text and metadata are saved alongside.

**Asking a question**
1. Your question is converted into an embedding using the same model.
2. FAISS finds the closest chunks (top 3), optionally limited to one document.
3. Those chunks are bundled into a prompt as context.
4. The Groq-hosted LLM writes an answer, and the sources come back with it.

```
React (Vercel) ──► FastAPI (Render) ──► FastEmbed ──► FAISS
                                              │
                         Groq LLM ◄── top 3 chunks as context
```

## API at a glance

| Method | Endpoint | What it does |
|--------|----------|--------------|
| POST | `/api/documents/upload-pdf` | Upload and index a PDF |
| GET | `/api/documents/list` | List indexed documents |
| DELETE | `/api/documents/{document_id}` | Delete a document |
| POST | `/api/websites/scrape` | Index a website |
| POST | `/api/documents/ask` | Ask a question |
| GET | `/health` | Health check |

Example ask request:

```json
{
  "question": "What is Python?",
  "document_id": "document-uuid"
}
```

## Project layout

```
researchiq/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── routes/        # documents, websites, questions
│   │   └── services/      # pdf, website, chunking, embedding,
│   │                      # vector store/manager, llm
│   ├── storage/
│   ├── requirements.txt
│   └── .env
├── frontend/
│   └── src/               # App.jsx, api.js
└── docs/
    └── dashboard.png
```

## Running it locally

You'll need Python 3.12+, Node.js 18+, and a free [Groq API key](https://console.groq.com/).

**Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
GROQ_API_KEY=your_groq_api_key
FRONTEND_URL=http://localhost:5173
```

Start it:

```bash
uvicorn app.main:app --reload
```

It runs at `http://localhost:8000`, with Swagger docs at `/docs`.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Point the API base URL in `src/api.js` to `http://localhost:8000` while developing.

## Deploying

- **Render (backend):** add `GROQ_API_KEY` and `FRONTEND_URL` (your Vercel domain) as environment variables so CORS lets the frontend through.
- **Vercel (frontend):** set the API base URL to your Render backend.

## Things I learned along the way

- **Running out of memory on Render.** My first version used Sentence Transformers, which pulls in PyTorch, and it blew past Render's 512 MB free limit. Switching to FastEmbed (ONNX Runtime) with the same 384-dimension model family got the backend running.
- **CORS headaches.** The Vercel frontend couldn't talk to the Render backend until I added `CORSMiddleware` and allowed the frontend origin through an environment variable.
- **Keeping search simple.** I used `faiss.IndexFlatL2(384)` for exact search, which is a good fit for a prototype.

## Current limitations

I'd rather be upfront about where the project stands:

- Index files live on the backend's filesystem, which is ephemeral on Render's free tier, so they can disappear after a restart or redeploy.
- There's no sign-in yet, and all documents share one vector store.
- The Settings page isn't functional yet.
- Citations come from the prompt and aren't independently verified.
- Website scraping is basic and has no SSRF protection.
- Chat history only lives in your browser.

## What's next

- [ ] Sign up, sign in and sign out with JWT auth
- [ ] Per-user documents and isolation
- [ ] Persistent storage and PostgreSQL for metadata
- [ ] A working Settings page (appearance, profile, answer style)
- [ ] Better retrieval tuning and citation checks
- [ ] SSRF protection and cleaner website extraction
- [ ] Automated tests with pytest and Playwright

## About me

Built by **Your Name**. Feel free to reach out on [GitHub](https://github.com/your-username) or [LinkedIn](https://linkedin.com/in/your-profile).
