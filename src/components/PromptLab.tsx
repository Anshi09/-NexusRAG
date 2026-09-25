import React, { useState } from 'react';
import {
  Sliders,
  Play,
  CheckCircle,
  AlertTriangle,
  Clock,
  Coins,
  Cpu,
  Bookmark,
  ArrowRight,
  Code
} from 'lucide-react';
import { PROMPT_VARIANTS } from '../data/promptVariants';
import { PromptVariantId, QAResponse } from '../types/rag';

export const PromptLab: React.FC = () => {
  const [testQuestion, setTestQuestion] = useState(
    "How does a Raft cluster prevent split-brain when partitioned into minority and majority subnets?"
  );
  const [isRunning, setIsRunning] = useState(false);
  const [resultA, setResultA] = useState<QAResponse | null>(null);
  const [resultB, setResultB] = useState<QAResponse | null>(null);
  const [selectedInspectTab, setSelectedInspectTab] = useState<PromptVariantId>('variant-a');

  const handleRunComparison = async () => {
    if (!testQuestion.trim() || isRunning) return;
    setIsRunning(true);
    setResultA(null);
    setResultB(null);

    try {
      // Execute both variants in parallel
      const [resA, resB] = await Promise.all([
        fetch('/api/rag/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: testQuestion,
            model: 'gemini-3.8-flash',
            promptVariant: 'variant-a',
            topK: 4
          })
        }),
        fetch('/api/rag/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: testQuestion,
            model: 'gemini-3.8-flash',
            promptVariant: 'variant-b',
            topK: 4
          })
        })
      ]);

      const dataA = await resA.json();
      const dataB = await resB.json();
      setResultA(dataA);
      setResultB(dataB);
    } catch (err) {
      console.error('Prompt comparison error:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const sampleQuestions = [
    {
      title: "Raft Partition Handling",
      q: "How does a Raft cluster prevent split-brain when partitioned into minority and majority subnets?"
    },
    {
      title: "OAuth 2.1 PKCE Derivation",
      q: "How does PKCE calculate the code_challenge from the code_verifier, and what entropy is required?"
    },
    {
      title: "Kafka Exactly-Once Primitives",
      q: "What three foundational primitives enable Kafka Exactly-Once Semantics (EOS)?"
    },
    {
      title: "Ungrounded Trap (Shor's Algorithm)",
      q: "What is the quantum polynomial time algorithm invented by Peter Shor for factoring RSA prime numbers?"
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Prompt Engineering & Variant Iteration</h2>
            <p className="text-xs text-slate-400">
              Evaluate system instruction variants on grounding fidelity, exact citation extraction, and zero-hallucination refusal.
            </p>
          </div>
        </div>

        {/* Requirements Blueprint Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="font-semibold text-indigo-400 block mb-1">1. Role Instruction</span>
            <p className="text-slate-400">Authoritative technical verification agent. Strictly grounded in facts.</p>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="font-semibold text-emerald-400 block mb-1">2. Grounding Constraint</span>
            <p className="text-slate-400">Context-only answers. Extrapolation and outside trivia strictly prohibited.</p>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="font-semibold text-cyan-400 block mb-1">3. Citation Format</span>
            <p className="text-slate-400">Mandatory inline tags formatted as <code className="text-cyan-300 font-mono">[Doc: &lt;name&gt;, Chunk: &lt;idx&gt;]</code>.</p>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="font-semibold text-amber-400 block mb-1">4. Fallback Refusal</span>
            <p className="text-slate-400">Verbatim fallback: "I don't know based on the provided documents."</p>
          </div>
        </div>
      </div>

      {/* System Prompt Inspector Tabs */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex space-x-2">
            {(Object.keys(PROMPT_VARIANTS) as PromptVariantId[]).map((key) => {
              const variant = PROMPT_VARIANTS[key];
              const isSelected = selectedInspectTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedInspectTab(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {variant.name}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono text-slate-400">
            {PROMPT_VARIANTS[selectedInspectTab].badge}
          </span>
        </div>

        <div className="p-6 space-y-3">
          <p className="text-xs text-slate-300">
            {PROMPT_VARIANTS[selectedInspectTab].description}
          </p>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
            {PROMPT_VARIANTS[selectedInspectTab].systemInstruction}
          </div>
        </div>
      </div>

      {/* Side-by-Side Test Runner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
            <Play className="w-4 h-4 text-emerald-400" />
            <span>Interactive Side-by-Side Comparison Runner</span>
          </h3>

          <div className="flex flex-wrap gap-2 text-xs">
            {sampleQuestions.map((sq, i) => (
              <button
                key={i}
                onClick={() => setTestQuestion(sq.q)}
                className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition"
              >
                {sq.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={testQuestion}
            onChange={(e) => setTestQuestion(e.target.value)}
            placeholder="Enter test question to compare prompt variants..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <button
            onClick={handleRunComparison}
            disabled={isRunning || !testQuestion.trim()}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl font-medium text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shadow-md shadow-indigo-600/30 transition cursor-pointer"
          >
            {isRunning ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Running Both Variants...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Run Comparison</span>
              </>
            )}
          </button>
        </div>

        {/* Results Comparison Grid */}
        {(resultA || resultB) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
            {/* Variant A Result */}
            {resultA && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      Variant A (Strict Zero-Shot)
                    </span>
                    {resultA.isUngroundedRefusal ? (
                      <span className="text-[11px] text-amber-400 flex items-center space-x-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Refusal Triggered</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-400 flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Grounded Output</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
                    {resultA.answer}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-850 space-y-2 text-[11px]">
                  <div className="flex items-center space-x-1 text-slate-400">
                    <Bookmark className="w-3 h-3 text-indigo-400" />
                    <span>Citations: {resultA.citations.length} extracted</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 font-mono">
                    <span>{resultA.latencyMs} ms</span>
                    <span>{resultA.tokens.totalTokens} tokens</span>
                    <span className="text-emerald-400">${resultA.estimatedCost.toFixed(6)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Variant B Result */}
            {resultB && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Variant B (Few-Shot Exemplar)
                    </span>
                    {resultB.isUngroundedRefusal ? (
                      <span className="text-[11px] text-amber-400 flex items-center space-x-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Refusal Triggered</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-400 flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Grounded Output</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
                    {resultB.answer}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-850 space-y-2 text-[11px]">
                  <div className="flex items-center space-x-1 text-slate-400">
                    <Bookmark className="w-3 h-3 text-emerald-400" />
                    <span>Citations: {resultB.citations.length} extracted</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 font-mono">
                    <span>{resultB.latencyMs} ms</span>
                    <span>{resultB.tokens.totalTokens} tokens</span>
                    <span className="text-emerald-400">${resultB.estimatedCost.toFixed(6)}</span>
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
