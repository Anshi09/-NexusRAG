import React, { useState } from 'react';
import {
  BarChart3,
  Play,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  Coins,
  Cpu,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet
} from 'lucide-react';
import {
  BenchmarkRunSummary,
  BenchmarkResultItem,
  LLMModelId,
  PromptVariantId,
  EvaluationRubric
} from '../types/rag';
import { BENCHMARK_QUESTIONS } from '../data/benchmarkQuestions';
import { PROMPT_VARIANTS, AVAILABLE_MODELS } from '../data/promptVariants';

export const BenchmarkSuite: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<LLMModelId>('gemini-3.8-flash');
  const [selectedVariant, setSelectedVariant] = useState<PromptVariantId>('variant-a');
  const [isRunning, setIsRunning] = useState(false);
  const [summary, setSummary] = useState<BenchmarkRunSummary | null>(null);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const handleRunBenchmark = async () => {
    setIsRunning(true);
    try {
      const res = await fetch('/api/rag/benchmark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          promptVariant: selectedVariant,
          topK: 4,
          limit: 12
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data: BenchmarkRunSummary = await res.json();
      setSummary(data);
    } catch (err) {
      console.error('Benchmark execution failed:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const generateMarkdownTable = (): string => {
    if (!summary) return '';
    let md = `# NexusRAG Benchmark Report\n`;
    md += `**Model:** ${summary.model} | **Variant:** ${summary.promptVariant} | **Timestamp:** ${summary.timestamp}\n`;
    md += `**Overall Accuracy:** ${summary.accuracyPercentage}% | **Avg Latency:** ${summary.avgLatencyMs} ms | **P95 Latency:** ${summary.p95LatencyMs} ms | **Avg Cost / Query:** $${summary.avgCostPerQueryUsd.toFixed(6)}\n\n`;
    md += `| ID | Category | Question | Latency (ms) | Tokens | Cost ($) | Evaluation Score | Assessment |\n`;
    md += `|---|---|---|---|---|---|---|---|\n`;

    for (const item of summary.results) {
      const cleanQ = item.question.replace(/\|/g, '\\|');
      const cleanReason = item.scoreReason.replace(/\|/g, '\\|');
      md += `| ${item.questionId} | ${item.category} | ${cleanQ} | ${item.latencyMs} | ${item.tokens.totalTokens} | $${item.costUsd.toFixed(6)} | **${item.score.toUpperCase()}** | ${cleanReason} |\n`;
    }

    return md;
  };

  const handleCopyMarkdown = () => {
    const md = generateMarkdownTable();
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleDownloadCsv = () => {
    if (!summary) return;
    const headers = [
      'QuestionId',
      'Category',
      'Question',
      'Model',
      'PromptVariant',
      'LatencyMs',
      'PromptTokens',
      'CompletionTokens',
      'TotalTokens',
      'CostUsd',
      'Score',
      'ScoreReason',
      'TrapHandledCorrectly'
    ];

    const rows = summary.results.map(r => [
      r.questionId,
      `"${r.category.replace(/"/g, '""')}"`,
      `"${r.question.replace(/"/g, '""')}"`,
      r.model,
      r.promptVariant,
      r.latencyMs,
      r.tokens.promptTokens,
      r.tokens.completionTokens,
      r.tokens.totalTokens,
      r.costUsd.toFixed(7),
      r.score,
      `"${r.scoreReason.replace(/"/g, '""')}"`,
      r.isTrapHandledCorrectly
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexus_rag_benchmark_${summary.model}_${summary.promptVariant}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getRubricBadge = (score: EvaluationRubric) => {
    switch (score) {
      case 'correct':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" />
            <span>Correct</span>
          </span>
        );
      case 'partially_correct':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Check className="w-3 h-3" />
            <span>Partially Correct</span>
          </span>
        );
      case 'incorrect':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <AlertCircle className="w-3 h-3" />
            <span>Incorrect</span>
          </span>
        );
      case 'hallucinated':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/30">
            <AlertCircle className="w-3 h-3" />
            <span>Hallucinated</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header & Launcher */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Automated Technical Benchmark Suite</h2>
              <p className="text-xs text-slate-400">
                Runs 12 technical questions (including 2 ungrounded trap queries) to measure latency, cost, and grounding accuracy.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Model Select */}
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as LLMModelId)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
            >
              {AVAILABLE_MODELS.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            {/* Prompt Variant Select */}
            <select
              value={selectedVariant}
              onChange={(e) => setSelectedVariant(e.target.value as PromptVariantId)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
            >
              {Object.values(PROMPT_VARIANTS).map(v => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>

            {/* Run Button */}
            <button
              onClick={handleRunBenchmark}
              disabled={isRunning}
              className="flex items-center space-x-2 px-5 py-2 rounded-xl font-medium text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shadow-md shadow-indigo-600/30 transition cursor-pointer"
            >
              {isRunning ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Evaluating 12 Questions...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Benchmark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
            <span className="text-xs text-slate-400">Grounding Accuracy</span>
            <div className="text-2xl font-bold text-emerald-400 font-mono">
              {summary.accuracyPercentage}%
            </div>
            <span className="text-[11px] text-slate-500">
              {summary.correctCount} correct • {summary.partialCount} partial • {summary.incorrectCount + summary.hallucinatedCount} missed
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
            <span className="text-xs text-slate-400">Average Latency</span>
            <div className="text-2xl font-bold text-white font-mono">
              {summary.avgLatencyMs} <span className="text-sm font-normal text-slate-400">ms</span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              P95 Latency: {summary.p95LatencyMs} ms
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
            <span className="text-xs text-slate-400">Avg Cost / Query</span>
            <div className="text-2xl font-bold text-cyan-400 font-mono">
              ${summary.avgCostPerQueryUsd.toFixed(6)}
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              ~${(summary.avgCostPerQueryUsd * 1000).toFixed(4)} / 1K queries
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
            <span className="text-xs text-slate-400">Hallucination Rate</span>
            <div className={`text-2xl font-bold font-mono ${summary.hallucinatedCount === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {summary.hallucinatedCount === 0 ? '0.0%' : `${((summary.hallucinatedCount / summary.totalQuestions) * 100).toFixed(1)}%`}
            </div>
            <span className="text-[11px] text-slate-500">
              {summary.hallucinatedCount === 0 ? 'Strict refusal verified on trap questions' : 'Ungrounded assertion detected'}
            </span>
          </div>
        </div>
      )}

      {/* Action Bar & Rubric Breakdown */}
      {summary && (
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center space-x-3 text-xs">
            <span className="font-semibold text-slate-300">Score Breakdown:</span>
            <span className="text-emerald-400 font-medium">Correct: {summary.correctCount}</span>
            <span className="text-slate-600">•</span>
            <span className="text-cyan-400 font-medium">Partial: {summary.partialCount}</span>
            <span className="text-slate-600">•</span>
            <span className="text-rose-400 font-medium">Incorrect: {summary.incorrectCount}</span>
            <span className="text-slate-600">•</span>
            <span className="text-purple-400 font-medium">Hallucinated: {summary.hallucinatedCount}</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopyMarkdown}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMd ? 'Copied Markdown!' : 'Copy Markdown'}</span>
            </button>
            <button
              onClick={handleDownloadCsv}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* Detailed Benchmark Questions Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Evaluation Test Suite Results ({summary ? summary.results.length : BENCHMARK_QUESTIONS.length} Questions)
          </h3>
          <span className="text-xs text-slate-400">
            {summary ? `Run ID: ${summary.runId}` : 'Ready to execute'}
          </span>
        </div>

        <div className="divide-y divide-slate-800/70">
          {(summary ? summary.results : BENCHMARK_QUESTIONS.map(q => ({
            questionId: q.id,
            question: q.question,
            category: q.category,
            model: selectedModel,
            promptVariant: selectedVariant,
            answer: 'Click "Run Benchmark" to evaluate against current model & prompt variant.',
            citations: [],
            latencyMs: 0,
            tokens: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
            costUsd: 0,
            score: 'correct' as EvaluationRubric,
            scoreReason: 'Pending run',
            isTrapHandledCorrectly: false
          }))).map((item) => {
            const isExpanded = expandedItemId === item.questionId;
            const fullDef = BENCHMARK_QUESTIONS.find(b => b.id === item.questionId);

            return (
              <div key={item.questionId} className="p-4 hover:bg-slate-850/40 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-mono font-semibold uppercase text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                        {item.questionId}
                      </span>
                      <span className="text-[11px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 font-medium">
                        {item.category}
                      </span>
                      {fullDef?.isTrapQuestion && (
                        <span className="text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 font-medium">
                          ⚠️ Trap Question
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-semibold text-slate-200">
                      {item.question}
                    </h4>
                  </div>

                  <div className="flex items-center space-x-3 text-xs">
                    {summary && getRubricBadge(item.score)}

                    {summary && (
                      <div className="flex items-center space-x-2 text-slate-400 font-mono text-[11px]">
                        <span>{item.latencyMs}ms</span>
                        <span>•</span>
                        <span>${item.costUsd.toFixed(6)}</span>
                      </div>
                    )}

                    <button
                      onClick={() => setExpandedItemId(isExpanded ? null : item.questionId)}
                      className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Comparison: Actual vs Ground Truth */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Actual Generated Answer */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-indigo-400 font-medium">
                        <span>Generated Answer ({item.model})</span>
                        {item.citations.length > 0 && (
                          <span className="text-slate-400">{item.citations.length} Citations</span>
                        )}
                      </div>
                      <p className="text-slate-300 font-sans leading-relaxed whitespace-pre-wrap">
                        {item.answer}
                      </p>
                      {summary && (
                        <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-850">
                          Assessment: <span className="text-slate-200 font-medium">{item.scoreReason}</span>
                        </div>
                      )}
                    </div>

                    {/* Ground Truth Answer */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                      <span className="text-[11px] text-emerald-400 font-medium block">
                        Expected Ground Truth Answer
                      </span>
                      <p className="text-slate-300 font-sans leading-relaxed">
                        {fullDef?.groundTruthAnswer}
                      </p>
                      <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-850">
                        Required Keywords: <span className="text-slate-300 font-mono">{fullDef?.expectedKeywords.join(', ')}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
