import React, { useState } from 'react';
import {
  Scale,
  Zap,
  Clock,
  Coins,
  Cpu,
  Bookmark,
  CheckCircle,
  AlertTriangle,
  Play,
  ArrowRight
} from 'lucide-react';
import { QAResponse } from '../types/rag';
import { AVAILABLE_MODELS } from '../data/promptVariants';

export const ModelArena: React.FC = () => {
  const [testQuery, setTestQuery] = useState(
    "What constitutes Exactly-Once Semantics (EOS) in Apache Kafka, and how does the idempotent producer work?"
  );
  const [isRunning, setIsRunning] = useState(false);
  const [modelAResult, setModelAResult] = useState<QAResponse | null>(null);
  const [modelBResult, setModelBResult] = useState<QAResponse | null>(null);

  const handleRunArena = async () => {
    if (!testQuery.trim() || isRunning) return;
    setIsRunning(true);
    setModelAResult(null);
    setModelBResult(null);

    try {
      const [resA, resB] = await Promise.all([
        fetch('/api/rag/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: testQuery,
            model: 'gemini-3.8-flash',
            promptVariant: 'variant-a',
            topK: 4
          })
        }),
        fetch('/api/rag/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: testQuery,
            model: 'gemini-3.1-flash-lite',
            promptVariant: 'variant-a',
            topK: 4
          })
        })
      ]);

      const dataA = await resA.json();
      const dataB = await resB.json();
      setModelAResult(dataA);
      setModelBResult(dataB);
    } catch (err) {
      console.error('Model arena error:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const sampleArenaPrompts = [
    "What constitutes Exactly-Once Semantics (EOS) in Apache Kafka?",
    "How does the Kubernetes Horizontal Pod Autoscaler compute desired replicas?",
    "Why does OAuth 2.1 disallow the Resource Owner Password Credentials grant?",
    "Explain the internal battery specifications for the 2026 Tesla Roadster." // Trap
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Model Comparison Arena</h2>
            <p className="text-xs text-slate-400">
              Benchmark flagship reasoning (Gemini 3.8 Flash) against ultra-low latency & budget efficiency (Gemini 3.1 Flash-Lite).
            </p>
          </div>
        </div>

        {/* Specs Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {AVAILABLE_MODELS.map(model => (
            <div key={model.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-white">{model.name}</span>
                <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                  {model.provider}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-400 pt-1">
                <div>
                  <span className="block text-[10px] text-slate-500">Context Window</span>
                  <span className="font-mono text-slate-300">{model.contextWindow}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500">Input / 1M Tokens</span>
                  <span className="font-mono text-emerald-400">${model.inputCostPerM}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500">Output / 1M Tokens</span>
                  <span className="font-mono text-emerald-400">${model.outputCostPerM}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Query Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-300">Quick Test Cases:</span>
          <div className="flex flex-wrap gap-2 text-xs">
            {sampleArenaPrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => setTestQuery(p)}
                className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition"
              >
                {p.slice(0, 35)}...
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            placeholder="Type technical question for head-to-head model evaluation..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <button
            onClick={handleRunArena}
            disabled={isRunning || !testQuery.trim()}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl font-medium text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shadow-md shadow-indigo-600/30 transition cursor-pointer"
          >
            {isRunning ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Running Duel...</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>Run Duel</span>
              </>
            )}
          </button>
        </div>

        {/* Head-to-Head Comparison Cards */}
        {(modelAResult || modelBResult) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
            {/* Model A Result */}
            {modelAResult && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Gemini 3.8 Flash</h4>
                      <p className="text-[11px] text-slate-400">High-capacity reasoning engine</p>
                    </div>
                    {modelAResult.isUngroundedRefusal ? (
                      <span className="text-xs text-amber-400 flex items-center space-x-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Refused Out-of-Context</span>
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-400 flex items-center space-x-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Grounded Generation</span>
                      </span>
                    )}
                  </div>

                  <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 font-sans text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {modelAResult.answer}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Citations: {modelAResult.citations.length} sources</span>
                    </span>
                    <span className="font-mono text-emerald-400">
                      ${modelAResult.estimatedCost.toFixed(6)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{modelAResult.latencyMs} ms latency</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Cpu className="w-3 h-3 text-slate-400" />
                      <span>{modelAResult.tokens.totalTokens} tokens</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Model B Result */}
            {modelBResult && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Gemini 3.1 Flash-Lite</h4>
                      <p className="text-[11px] text-slate-400">Ultra-low latency & cost leader</p>
                    </div>
                    {modelBResult.isUngroundedRefusal ? (
                      <span className="text-xs text-amber-400 flex items-center space-x-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Refused Out-of-Context</span>
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-400 flex items-center space-x-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Grounded Generation</span>
                      </span>
                    )}
                  </div>

                  <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 font-sans text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {modelBResult.answer}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Bookmark className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Citations: {modelBResult.citations.length} sources</span>
                    </span>
                    <span className="font-mono text-emerald-400">
                      ${modelBResult.estimatedCost.toFixed(6)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{modelBResult.latencyMs} ms latency</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Cpu className="w-3 h-3 text-slate-400" />
                      <span>{modelBResult.tokens.totalTokens} tokens</span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
