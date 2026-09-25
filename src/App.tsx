/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { ChatAssistant } from './components/ChatAssistant';
import { KnowledgeBase } from './components/KnowledgeBase';
import { PromptLab } from './components/PromptLab';
import { ModelArena } from './components/ModelArena';
import { BenchmarkSuite } from './components/BenchmarkSuite';
import { DeploymentGuide } from './components/DeploymentGuide';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [documentCount, setDocumentCount] = useState<number>(4);
  const [chunkCount, setChunkCount] = useState<number>(16);
  const [totalTokens, setTotalTokens] = useState<number>(5800);
  const [isReloading, setIsReloading] = useState<boolean>(false);

  const fetchDocumentStats = async () => {
    try {
      const res = await fetch('/api/rag/documents');
      if (res.ok) {
        const data = await res.json();
        setDocumentCount(data.documents ? data.documents.length : 0);
        setChunkCount(data.totalChunks || 0);
        setTotalTokens(data.totalTokens || 0);
      }
    } catch (err) {
      console.warn('Unable to query document stats:', err);
    }
  };

  useEffect(() => {
    fetchDocumentStats();
  }, []);

  const handleResetDocs = async () => {
    setIsReloading(true);
    try {
      const res = await fetch('/api/rag/reset', { method: 'POST' });
      if (res.ok) {
        await fetchDocumentStats();
      }
    } catch (err) {
      console.error('Failed to reset docs:', err);
    } finally {
      setIsReloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation & Vector Telemetry */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        documentCount={documentCount}
        chunkCount={chunkCount}
        totalTokens={totalTokens}
        isReloading={isReloading}
        onResetDocs={handleResetDocs}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {activeTab === 'chat' && (
          <ChatAssistant documentCount={documentCount} />
        )}
        {activeTab === 'knowledge' && (
          <KnowledgeBase onDocsChanged={fetchDocumentStats} />
        )}
        {activeTab === 'prompt-lab' && (
          <PromptLab />
        )}
        {activeTab === 'model-arena' && (
          <ModelArena />
        )}
        {activeTab === 'benchmark' && (
          <BenchmarkSuite />
        )}
        {activeTab === 'deployment' && (
          <DeploymentGuide />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>NexusRAG Vector Pipeline Active</span>
            <span>•</span>
            <span>gemini-embedding-2-preview</span>
          </div>
          <div>
            Built with Google GenAI SDK, Express, React, and Tailwind CSS
          </div>
        </div>
      </footer>
    </div>
  );
}
