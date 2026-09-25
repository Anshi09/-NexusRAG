import React from 'react';
import {
  Brain,
  MessageSquare,
  FileText,
  Sliders,
  Scale,
  BarChart3,
  Cloud,
  CheckCircle2,
  RefreshCw,
  Database
} from 'lucide-react';

export type ActiveTab = 'chat' | 'knowledge' | 'prompt-lab' | 'model-arena' | 'benchmark' | 'deployment';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  documentCount: number;
  chunkCount: number;
  totalTokens: number;
  isReloading: boolean;
  onResetDocs: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  documentCount,
  chunkCount,
  totalTokens,
  isReloading,
  onResetDocs
}) => {
  const tabs = [
    { id: 'chat', label: 'Q&A Assistant', icon: MessageSquare },
    { id: 'knowledge', label: 'Knowledge Base', icon: FileText, count: documentCount },
    { id: 'prompt-lab', label: 'Prompt Lab', icon: Sliders },
    { id: 'model-arena', label: 'Model Arena', icon: Scale },
    { id: 'benchmark', label: 'Benchmarking', icon: BarChart3 },
    { id: 'deployment', label: 'Cloud Deployment', icon: Cloud }
  ] as const;

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight text-white">NexusRAG</span>
                <span className="text-[10px] uppercase font-semibold tracking-wider bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-1.5 py-0.5 rounded">
                  v2.4 Core
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Grounded Technical Q&A • Vector Index • Benchmark Suite
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="hidden lg:flex items-center space-x-4 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
            <div className="flex items-center space-x-1.5">
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-slate-400">Index:</span>
              <span className="font-medium text-white">{documentCount} docs</span>
              <span className="text-slate-600">•</span>
              <span className="font-medium text-emerald-400">{chunkCount} chunks</span>
              <span className="text-slate-600">•</span>
              <span className="font-medium text-slate-400">~{totalTokens.toLocaleString()} tokens</span>
            </div>
            <div className="h-3 w-px bg-slate-800" />
            <div className="flex items-center space-x-1.5 text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Vector Store Ready</span>
            </div>
            <button
              onClick={onResetDocs}
              disabled={isReloading}
              title="Reset knowledge base to default technical specs"
              className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isReloading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 overflow-x-auto py-2 border-t border-slate-800/60 no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {'count' in tab && tab.count !== undefined && (
                  <span
                    className={`ml-1 text-[11px] px-1.5 py-0.2 rounded-full ${
                      isActive ? 'bg-indigo-700 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
