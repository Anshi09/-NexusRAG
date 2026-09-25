import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  SlidersHorizontal,
  Bookmark,
  CheckCircle,
  AlertTriangle,
  Clock,
  Coins,
  Cpu,
  FileText,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import {
  QAResponse,
  LLMModelId,
  PromptVariantId,
  RetrievedChunk,
  Citation
} from '../types/rag';
import { PROMPT_VARIANTS, AVAILABLE_MODELS } from '../data/promptVariants';

interface ChatAssistantProps {
  documentCount: number;
}

const SAMPLE_QUICK_QUESTIONS = [
  "How does Raft leader election handle split-votes and network partitions?",
  "What is the mathematical formula for Kubernetes Horizontal Pod Autoscaler?",
  "Why was the Implicit Grant flow deprecated in OAuth 2.1?",
  "What three primitives ensure Kafka Exactly-Once Semantics (EOS)?",
  "How do vector clocks detect concurrent conflicting writes?",
  "What is Peter Shor's algorithm for factoring prime numbers?" // Trap question
];

export const ChatAssistant: React.FC<ChatAssistantProps> = ({ documentCount }) => {
  const [messages, setMessages] = useState<QAResponse[]>([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<LLMModelId>('gemini-3.8-flash');
  const [selectedVariant, setSelectedVariant] = useState<PromptVariantId>('variant-a');
  const [topK, setTopK] = useState(4);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.20);
  const [showConfig, setShowConfig] = useState(false);
  const [activeChunkModal, setActiveChunkModal] = useState<RetrievedChunk | null>(null);
  const [expandedChunksMessageId, setExpandedChunksMessageId] = useState<string | null>(null);

  const handleSend = async (questionToSend?: string) => {
    const query = (questionToSend || inputQuestion).trim();
    if (!query || isLoading) return;

    setIsLoading(true);
    setInputQuestion('');

    try {
      const res = await fetch('/api/rag/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: query,
          model: selectedModel,
          promptVariant: selectedVariant,
          topK,
          similarityThreshold
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data: QAResponse = await res.json();
      setMessages(prev => [...prev, data]);
    } catch (err) {
      console.error('Failed to submit question:', err);
      // Fallback local error card
      const fallbackErrorMsg: QAResponse = {
        id: `err_${Date.now()}`,
        question: query,
        answer: `Encountered an error while querying the RAG pipeline: ${(err as Error).message}. Verify that the server is running and your GEMINI_API_KEY is active in Settings > Secrets.`,
        citations: [],
        retrievedChunks: [],
        modelUsed: selectedModel,
        promptVariantUsed: selectedVariant,
        latencyMs: 120,
        tokens: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        estimatedCost: 0,
        isUngroundedRefusal: false
      };
      setMessages(prev => [...prev, fallbackErrorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCitationClick = (citation: Citation, message: QAResponse) => {
    const chunk = message.retrievedChunks.find(
      c => c.docName.toLowerCase().includes(citation.docName.toLowerCase()) && c.chunkIndex === citation.chunkIndex
    );
    if (chunk) {
      setActiveChunkModal(chunk);
    } else {
      // Create synthetic preview if not found directly
      setActiveChunkModal({
        id: citation.chunkId,
        docId: citation.docName,
        docName: citation.docName,
        chunkIndex: citation.chunkIndex,
        text: citation.quotedSnippet || 'Chunk details retrieved from vector store.',
        tokenCount: 150,
        similarityScore: citation.relevanceScore || 0.85
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner / Configuration Drawer */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">RAG Generation Controls</h2>
              <p className="text-xs text-slate-400">
                Active Model: <span className="text-indigo-300 font-medium">{AVAILABLE_MODELS.find(m => m.id === selectedModel)?.name}</span> • Prompt: <span className="text-emerald-300 font-medium">{PROMPT_VARIANTS[selectedVariant].name}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showConfig ? 'Hide Parameters' : 'Tune Parameters'}</span>
            </button>
            {messages.length > 0 && (
              <button
                onClick={() => setMessages([])}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-slate-800 border border-slate-800 transition"
              >
                Clear Chat
              </button>
            )}
          </div>
        </div>

        {/* Expandable Parameters Panel */}
        {showConfig && (
          <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Model Select */}
            <div>
              <label className="block font-medium text-slate-300 mb-1">Inference Model</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value as LLMModelId)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {AVAILABLE_MODELS.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.contextWindow})
                  </option>
                ))}
              </select>
            </div>

            {/* Prompt Variant Select */}
            <div>
              <label className="block font-medium text-slate-300 mb-1">Prompt Variant</label>
              <select
                value={selectedVariant}
                onChange={(e) => setSelectedVariant(e.target.value as PromptVariantId)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {Object.values(PROMPT_VARIANTS).map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Top-K Chunks Slider */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-medium text-slate-300">Top-K Retrieval</span>
                <span className="font-mono text-indigo-400 font-semibold">{topK} chunks</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            {/* Similarity Threshold Slider */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-medium text-slate-300">Min Cosine Sim</span>
                <span className="font-mono text-emerald-400 font-semibold">{similarityThreshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.60"
                step="0.05"
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Quick Question Inspiration Pills */}
      {messages.length === 0 && (
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 text-center space-y-3">
          <div className="inline-flex p-3 rounded-full bg-indigo-500/10 text-indigo-400 mb-1">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-white">Ask Grounded Technical Questions</h3>
          <p className="text-xs text-slate-400 max-w-xl mx-auto">
            The assistant extracts semantic chunks from the indexed documents ({documentCount} active), passes them to the LLM with strict grounding constraints, and provides clickable source citations.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 max-w-4xl mx-auto">
            {SAMPLE_QUICK_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q)}
                className="text-left text-xs bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60 px-3 py-1.5 rounded-lg transition"
              >
                {idx === SAMPLE_QUICK_QUESTIONS.length - 1 ? (
                  <span className="text-amber-400 font-medium">⚠️ Trap Question: </span>
                ) : null}
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages Timeline */}
      <div className="space-y-5">
        {messages.map((msg) => {
          const isExpanded = expandedChunksMessageId === msg.id;
          return (
            <div
              key={msg.id}
              className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm transition"
            >
              {/* Question Header */}
              <div className="bg-slate-950/70 px-5 py-3.5 border-b border-slate-800 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      Query
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {msg.modelUsed} • {PROMPT_VARIANTS[msg.promptVariantUsed]?.badge || msg.promptVariantUsed}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100">{msg.question}</h3>
                </div>

                {/* Grounding Status Pill */}
                <div>
                  {msg.isUngroundedRefusal ? (
                    <span className="inline-flex items-center space-x-1 text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Refusal: Out of Context</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Strictly Grounded</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Answer Content */}
              <div className="px-5 py-4 space-y-4">
                <div className="prose prose-invert prose-sm max-w-none text-slate-200 leading-relaxed whitespace-pre-line">
                  {msg.answer}
                </div>

                {/* Extracted Citations Bar */}
                {msg.citations.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <div className="flex items-center space-x-2 mb-2">
                      <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-xs font-semibold text-slate-300">
                        Referenced Sources ({msg.citations.length}):
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {msg.citations.map((c, i) => (
                        <button
                          key={i}
                          onClick={() => handleCitationClick(c, msg)}
                          className="group inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-700/50 transition cursor-pointer shadow-sm"
                          title="Click to view full chunk content and similarity score"
                        >
                          <FileText className="w-3 h-3 text-indigo-400 group-hover:scale-110 transition" />
                          <span className="font-medium">{c.docName}</span>
                          <span className="text-indigo-400">#chunk_{c.chunkIndex}</span>
                          {c.relevanceScore && (
                            <span className="text-[10px] text-emerald-400 bg-emerald-950/70 px-1 rounded">
                              {(c.relevanceScore * 100).toFixed(0)}%
                            </span>
                          )}
                          <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Metrics & Toggle Retrieved Chunks */}
                <div className="pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center space-x-1 text-slate-300 font-mono">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{msg.latencyMs} ms</span>
                    </span>
                    <span className="flex items-center space-x-1 text-slate-300 font-mono">
                      <Cpu className="w-3 h-3 text-slate-400" />
                      <span>{msg.tokens.totalTokens} tokens</span>
                    </span>
                    <span className="flex items-center space-x-1 text-emerald-400 font-mono">
                      <Coins className="w-3 h-3" />
                      <span>${msg.estimatedCost.toFixed(6)}</span>
                    </span>
                  </div>

                  <button
                    onClick={() => setExpandedChunksMessageId(isExpanded ? null : msg.id)}
                    className="flex items-center space-x-1 text-indigo-400 hover:text-indigo-300 font-medium transition"
                  >
                    <span>
                      {isExpanded ? 'Hide' : 'Inspect'} {msg.retrievedChunks.length} Retrieved Chunks
                    </span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Collapsible Retrieved Chunks Detail */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-800 space-y-3 bg-slate-950/60 p-3 rounded-lg">
                    <h4 className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Top-K Chunks Passed to Context</span>
                      <span className="text-[11px] font-normal text-slate-400">
                        Ranked by Cosine Similarity
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {msg.retrievedChunks.map((chunk, idx) => (
                        <div
                          key={chunk.id || idx}
                          onClick={() => setActiveChunkModal(chunk)}
                          className="bg-slate-900 border border-slate-800 hover:border-indigo-500/50 p-2.5 rounded-lg cursor-pointer transition space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-slate-200 truncate max-w-[200px]">
                              {chunk.docName}
                            </span>
                            <span className="font-mono text-emerald-400 font-medium bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
                              Sim: {chunk.similarityScore.toFixed(3)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Section: <span className="text-slate-300">{chunk.section || 'General'}</span> • Chunk #{chunk.chunkIndex}
                          </div>
                          <p className="text-xs text-slate-300 line-clamp-3 font-mono bg-slate-950 p-1.5 rounded text-[11px] leading-relaxed">
                            {chunk.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Input Box */}
      <div className="sticky bottom-4 z-20">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative bg-slate-900/95 backdrop-blur border border-slate-700/80 rounded-2xl shadow-xl p-2 flex items-center gap-2 ring-1 ring-white/10"
        >
          <input
            type="text"
            value={inputQuestion}
            onChange={(e) => setInputQuestion(e.target.value)}
            placeholder="Ask a technical question (e.g., 'How does Raft handle network partitions?')..."
            disabled={isLoading}
            className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !inputQuestion.trim()}
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl font-medium text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white shadow-md shadow-indigo-600/30 transition cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Searching & Reasoning...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Ask</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Chunk Modal */}
      {activeChunkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {activeChunkModal.docName}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Chunk #{activeChunkModal.chunkIndex} • ID: {activeChunkModal.id}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                {activeChunkModal.similarityScore !== undefined && (
                  <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-950/80 border border-emerald-800/50 px-2 py-1 rounded">
                    Score: {activeChunkModal.similarityScore.toFixed(4)}
                  </span>
                )}
                <button
                  onClick={() => setActiveChunkModal(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-2">
              <div className="text-xs text-slate-400">
                Section: <span className="text-slate-200 font-medium">{activeChunkModal.section || 'General'}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed selection:bg-indigo-500">
                {activeChunkModal.text}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
              <span>Token estimate: ~{activeChunkModal.tokenCount || 200} tokens</span>
              <button
                onClick={() => setActiveChunkModal(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium transition"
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
