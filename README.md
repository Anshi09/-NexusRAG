# NexusRAG — Technical Knowledge Assistant & RAG Benchmarking

NexusRAG is a full-stack retrieval-augmented generation (RAG) application for asking questions over technical documents and comparing retrieval, prompt and model configurations. It combines a React/TypeScript interface, a Node/Express server and a Python RAG service.

## Features

- Upload and work with PDF, Markdown and text knowledge sources.
- Document ingestion, chunking and embedding workflow.
- Retrieval-backed question answering with source-oriented context.
- Prompt experimentation through a prompt lab.
- Model comparison through a model arena.
- Benchmark suite and CLI entry point for evaluation.
- Deployment examples for Azure Container Apps and Google Cloud Run.
- Dockerfile and Docker Compose configuration.

## Architecture

```text
React + TypeScript UI
        |
   Express server
        |
  Python RAG service
        |
 Document parsing → Chunking → Embeddings
        |
   Vector retrieval
        |
  Context-grounded answer
        |
   Benchmark / evaluation
```

## Technology stack

- TypeScript, React and Vite
- Node.js and Express
- Python and FastAPI
- Google GenAI SDK
- NumPy and document parsing libraries
- Docker
- Azure Container Apps and Google Cloud Run deployment assets

## Repository structure

```text
.
├── src/
│   ├── components/
│   ├── data/
│   └── types/
├── python_rag/
│   ├── app.py
│   ├── cli_rag.py
│   ├── rag_engine.py
│   └── requirements.txt
├── server.ts
├── benchmark_cli.py
├── Dockerfile
├── docker-compose.yml
├── deploy/
└── .env.example
```

## Prerequisites

- Node.js and npm
- Python 3.10+
- Docker (optional, for container workflows)
- Gemini API key for configured model/embedding calls

## Local setup

### 1. Clone and install frontend/server dependencies

```bash
git clone https://github.com/Anshi09/-NexusRAG.git
cd -NexusRAG
npm install
```

### 2. Configure environment

Create a local `.env` file based on `.env.example`:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Keep real API keys out of Git.

### 3. Install Python service dependencies

```bash
cd python_rag
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

### 4. Start the application

```bash
npm run dev
```

The development script runs `server.ts` through `tsx`. Use the local URL printed by the application. Check the Python service configuration in `python_rag/app.py` and `server.ts` if the API runs on a separate port or process in your environment.

## Docker

The repository includes `Dockerfile` and `docker-compose.yml`. Review the service configuration and supply required environment variables before running:

```bash
docker compose up --build
```

## Evaluation

A benchmark CLI is included:

```bash
python benchmark_cli.py --help
```

Use the CLI help output for the currently supported arguments and configure any required API credentials before running evaluations. Report retrieval quality and answer-grounding metrics with the dataset and model settings used.

## Responsible use

- RAG can still return incorrect or unsupported answers. Validate important claims against the original documents.
- Treat uploaded documents and API credentials as sensitive.
- Do not describe benchmark scores as general accuracy without documenting the evaluation dataset and methodology.

## Roadmap

- Add sample documents and reproducible benchmark commands.
- Publish evaluation methodology, metrics and example reports.
- Add integration tests across the frontend, Node server and Python service.
- Add screenshots and a deployed demo.

## License

No license file is currently included.
