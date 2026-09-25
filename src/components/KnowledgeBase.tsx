import React, { useState, useEffect } from 'react';
import {
  UploadCloud,
  FileText,
  Layers,
  Database,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Search,
  Eye,
  FileCode,
  AlertCircle
} from 'lucide-react';
import { IngestedDocument, DocumentChunk } from '../types/rag';

interface KnowledgeBaseProps {
  onDocsChanged: () => void;
}

export const KnowledgeBase: React.FC<KnowledgeBaseProps> = ({ onDocsChanged }) => {
  const [documents, setDocuments] = useState<IngestedDocument[]>([]);
  const [chunks, setChunks] = useState<DocumentChunk[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('all');
  const [chunkSearch, setChunkSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [selectedChunk, setSelectedChunk] = useState<DocumentChunk | null>(null);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/rag/documents');
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  const fetchChunks = async () => {
    try {
      const url = selectedDocId === 'all'
        ? '/api/rag/chunks?limit=100'
        : `/api/rag/chunks?docId=${selectedDocId}&limit=100`;
      const res = await fetch(url);
      const data = await res.json();
      setChunks(data.chunks || []);
    } catch (err) {
      console.error('Error fetching chunks:', err);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  useEffect(() => {
    fetchChunks();
  }, [selectedDocId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadMessage(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/rag/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload document');
      }

      setUploadMessage({ text: `Successfully ingested "${file.name}" into ${data.document.chunkCount} vector chunks.` });
      await fetchDocuments();
      await fetchChunks();
      onDocsChanged();
    } catch (err) {
      setUploadMessage({ text: (err as Error).message, isError: true });
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleResetKnowledgeBase = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/rag/reset', { method: 'POST' });
      if (res.ok) {
        setUploadMessage({ text: 'Reset knowledge base to 4 default technical specifications.' });
        await fetchDocuments();
        await fetchChunks();
        onDocsChanged();
      }
    } catch (err) {
      console.error('Reset error:', err);
    } finally {
      setIsResetting(false);
    }
  };

  const filteredChunks = chunks.filter(c => {
    if (!chunkSearch.trim()) return true;
    const term = chunkSearch.toLowerCase();
    return c.text.toLowerCase().includes(term) ||
      c.docName.toLowerCase().includes(term) ||
      (c.section && c.section.toLowerCase().includes(term));
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header & Upload Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Zone */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Document Ingestion Pipeline</h2>
                  <p className="text-xs text-slate-400">
                    Accepts PDF, Markdown, TXT, or Code files. Chunks with ~500 tokens & 50 token overlap.
                  </p>
                </div>
              </div>

              <button
                onClick={handleResetKnowledgeBase}
                disabled={isResetting}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                <span>Reset to Sample Specs</span>
              </button>
            </div>

            <div className="relative border-2 border-dashed border-slate-700 hover:border-indigo-500/80 rounded-xl p-8 text-center transition group bg-slate-950/40">
              <input
                type="file"
                accept=".pdf,.txt,.md,.json,.py,.yaml,.yml"
                onChange={handleFileUpload}
                disabled={isUploading}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
              />
              <div className="space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-800/80 group-hover:bg-indigo-600/20 text-slate-400 group-hover:text-indigo-400 flex items-center justify-center transition">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    {isUploading ? 'Extracting text & generating dense embeddings...' : 'Click or drag files here to upload'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Supports PDF, Markdown (.md), Plain Text (.txt), JSON, Code (up to 25MB)
                  </p>
                </div>
              </div>
            </div>

            {uploadMessage && (
              <div
                className={`mt-4 p-3 rounded-lg text-xs flex items-center space-x-2 ${
                  uploadMessage.isError
                    ? 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                    : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {uploadMessage.isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{uploadMessage.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Index Quick Summary Stats */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center space-x-2 mb-3">
              <Database className="w-4 h-4 text-indigo-400" />
              <span>Vector Database Status</span>
            </h3>
            <div className="space-y-3">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400">Total Documents:</span>
                <span className="text-sm font-bold text-white">{documents.length}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400">Active Chunks:</span>
                <span className="text-sm font-bold text-emerald-400">{chunks.length}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400">Embedding Engine:</span>
                <span className="text-xs font-mono text-indigo-300">gemini-embedding-2</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400">Vector Metric:</span>
                <span className="text-xs font-mono text-cyan-300">Cosine Similarity</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center space-x-1.5 pt-2 border-t border-slate-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>In-memory vector store synchronized</span>
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">Ingested Document Library</h3>
            <span className="text-xs text-slate-400">({documents.length} documents indexed)</span>
          </div>
        </div>

        <div className="divide-y divide-slate-800/80">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="p-5 hover:bg-slate-850/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2.5">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <FileCode className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-200">{doc.name}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    {doc.type}
                  </span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-1 max-w-2xl pl-8">
                  {doc.summary || 'Indexed document available for semantic retrieval.'}
                </p>
              </div>

              <div className="flex items-center space-x-4 text-xs font-mono pl-8 sm:pl-0">
                <div className="text-right">
                  <div className="text-emerald-400 font-semibold">{doc.chunkCount} chunks</div>
                  <div className="text-slate-500 text-[10px]">~{doc.totalTokens} tokens</div>
                </div>
                <button
                  onClick={() => setSelectedDocId(doc.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-xs font-sans transition flex items-center space-x-1"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Inspect Chunks</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chunk Explorer Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">Chunk Inspector & Vector Verification</h3>
            <span className="text-xs text-slate-400">({filteredChunks.length} chunks displayed)</span>
          </div>

          <div className="flex items-center space-x-3">
            {/* Filter by Document */}
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="all">All Documents ({documents.length})</option>
              {documents.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search chunks..."
                value={chunkSearch}
                onChange={(e) => setChunkSearch(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Chunks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChunks.slice(0, 18).map((chunk) => (
            <div
              key={chunk.id}
              onClick={() => setSelectedChunk(chunk)}
              className="bg-slate-950 border border-slate-800 hover:border-indigo-500/60 p-4 rounded-xl cursor-pointer transition space-y-2 flex flex-col justify-between group"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 truncate max-w-[180px]">
                    {chunk.docName}
                  </span>
                  <span className="text-[10px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                    Chunk #{chunk.chunkIndex}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Section: <span className="text-slate-300">{chunk.section || 'General'}</span>
                </div>
                <p className="text-xs font-mono text-slate-400 group-hover:text-slate-300 line-clamp-4 leading-relaxed bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                  {chunk.text}
                </p>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-850">
                <span>~{chunk.tokenCount} tokens</span>
                <span className="text-indigo-400 group-hover:underline flex items-center space-x-1">
                  <span>View Full</span>
                  <Eye className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Chunk Modal */}
      {selectedChunk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">{selectedChunk.docName}</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Chunk Index #{selectedChunk.chunkIndex} • ID: {selectedChunk.id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedChunk(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              <div className="text-xs text-slate-400">
                Section: <span className="text-slate-200 font-medium">{selectedChunk.section || 'General'}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                {selectedChunk.text}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
              <span>Estimated Tokens: ~{selectedChunk.tokenCount}</span>
              <button
                onClick={() => setSelectedChunk(null)}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
