/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  ShieldCheck, 
  UploadCloud, 
  FileText, 
  Database, 
  Search, 
  Settings, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronRight
} from 'lucide-react';

export default function App() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'analyzing' | 'complete' | 'error'>('idle');
  const [inputType, setInputType] = useState<'file' | 'text'>('text');
  const [textQuery, setTextQuery] = useState('What are the security requirements?');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');
  
  const [stats, setStats] = useState({
    docs: 0,
    tokens: 0,
    flags: 0
  });

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleStartAnalysis = async (filename = 'Regulatory_Mandate', fileToUpload?: File) => {
    setIsUploading(true);
    setUploadStatus('analyzing');
    setErrorMessage('');
    setAnalysisResult(null);
    
    try {
      let response;
      if (inputType === 'text') {
        response = await fetch('http://127.0.0.1:8000/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: textQuery })
        });
      } else {
        const file = fileToUpload || selectedFile;
        if (file) {
          const formData = new FormData();
          formData.append('file', file);
          response = await fetch('http://127.0.0.1:8000/upload', {
            method: 'POST',
            body: formData
          });
        } else {
          // No file selected, fall back to text query
          response = await fetch('http://127.0.0.1:8000/audit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: "Analyze document: " + filename })
          });
        }
      }

      if (!response.ok) {
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setAnalysisResult(data);
      
      setStats(prev => ({
        docs: prev.docs + (inputType === 'file' ? 1 : 0),
        tokens: prev.tokens + 0.01,
        flags: prev.flags + (data.flag_count ?? (data.action_required ? 1 : 0))
      }));

      setUploadStatus('complete');
    } catch (error: any) {
      console.error("Backend connection failed:", error);
      setErrorMessage(error.message || 'Failed to connect to backend on http://127.0.0.1:8000');
      setUploadStatus('error');
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setSelectedFile(file);
      handleStartAnalysis(file.name, file);
    }
  };

  const currentDocName = selectedFile ? selectedFile.name : (inputType === 'text' ? 'Analysis_Result' : 'New_Regulatory_Mandate.pdf');

  return (
    <div className="flex h-screen w-full bg-slate-900 font-sans text-slate-200 overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 flex flex-col hidden md:flex border-r border-slate-700 bg-slate-800">
        <div className="p-6 flex items-center space-x-3 text-white border-b border-slate-700">
          <ShieldCheck className="w-6 h-6 text-indigo-500" />
          <div>
            <h1 className="font-bold text-white tracking-tight">ComplyRAG</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mt-0.5 font-semibold">Enterprise Engine</p>
          </div>
        </div>
        
        <nav className="flex-1 py-4 space-y-1 px-4">
          <NavItem icon={<Search className="w-5 h-5" />} label="Compliance Audit" active />
          <NavItem icon={<Database className="w-5 h-5" />} label="Vector Database" />
          <NavItem icon={<FileText className="w-5 h-5" />} label="Internal Policies" />
          <NavItem icon={<Settings className="w-5 h-5" />} label="System Config" />
        </nav>
        
        <div className="p-4 border-t border-slate-700 bg-slate-900/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-500 uppercase font-bold">System Load</span>
            <span className="text-[10px] text-emerald-400 font-mono">Optimal</span>
          </div>
          <div className="w-full bg-slate-700 h-1 rounded-full">
            <div className="bg-emerald-500 h-1 w-1/3 rounded-full"></div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 px-8 flex items-center justify-between bg-slate-800/50 border-b border-slate-700 shrink-0">
          <div className="flex items-center space-x-4">
            <div className="bg-indigo-500/10 text-indigo-400 text-[10px] font-bold px-2 py-1 rounded border border-indigo-500/20 uppercase">Core Framework</div>
            <h2 className="text-sm font-medium text-slate-300">Regulatory Analysis Dashboard</h2>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-xs text-slate-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-px"></span>
              <span>Vector DB: Connected</span>
            </div>
            <div className="h-7 w-7 rounded-sm bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold border border-indigo-500/30">
              AD
            </div>
          </div>
        </header>

        {/* Scrollable Dashboard */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">

          {/* Top Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard 
              title="Indexed Documents" 
              value={stats.docs.toLocaleString()} 
              subtitle={inputType === 'file' && uploadStatus === 'complete' ? "+1 session updates" : "Ready"}
              icon={<Database className="w-5 h-5 text-indigo-400" />} 
            />
            <MetricCard 
              title="Total Tokens Stored" 
              value={`${stats.tokens.toFixed(2)}M`} 
              subtitle="ChromaDB / 384 dim (MiniLM)"
              icon={<FileText className="w-5 h-5 text-emerald-400" />} 
            />
            <MetricCard 
              title="Active Flags" 
              value={stats.flags.toString()} 
              subtitle="Require manual review"
              icon={<AlertTriangle className="w-5 h-5 text-amber-500" />} 
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            {/* Upload & RAG Pipeline Trigger */}
            <div className="lg:col-span-2 bg-slate-800/50 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-700 bg-slate-900/30 flex justify-between items-center">
                <h2 className="text-sm font-medium text-slate-300">New Regulatory Input</h2>
                <div className="flex bg-slate-900 rounded-md p-1 border border-slate-700/50">
                  <button 
                    onClick={() => setInputType('file')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${inputType === 'file' ? 'bg-indigo-500/20 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                  >File Upload</button>
                  <button 
                    onClick={() => setInputType('text')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${inputType === 'text' ? 'bg-indigo-500/20 text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                  >Raw Text</button>
                </div>
              </div>
              
              <div className="p-6 flex-1 flex flex-col justify-center">
                {uploadStatus === 'idle' && (
                  inputType === 'file' ? (
                    <div 
                      className="border-2 border-dashed border-slate-600 bg-slate-900/50 rounded-lg p-8 flex flex-col items-center justify-center text-slate-400 hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept=".pdf,.docx,.txt"
                        onChange={handleFileChange}
                      />
                      <UploadCloud className="w-10 h-10 mb-3 text-slate-500" />
                      <p className="font-medium text-sm text-slate-300">Drag & drop new regulation document</p>
                      <p className="text-xs text-slate-500 mt-1">Supports PDF, DOCX (Max 50MB)</p>
                      <button className="mt-5 px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded text-xs font-semibold border border-slate-600 transition">
                        Browse Files
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col h-full">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Test Semantic Search (Phase 3)</label>
                      <textarea 
                        className="w-full flex-1 bg-slate-900/50 border border-slate-700 rounded-lg p-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition resize-none"
                        placeholder="Enter query... (e.g., 'What are the security requirements?')"
                        value={textQuery}
                        onChange={(e) => setTextQuery(e.target.value)}
                        rows={4}
                      ></textarea>
                      <div className="mt-4 flex justify-end">
                        <button 
                          onClick={() => handleStartAnalysis()}
                          className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold transition"
                        >
                          Run ChromaDB Query
                        </button>
                      </div>
                    </div>
                  )
                )}

                {uploadStatus === 'analyzing' && (
                  <div className="py-10 flex flex-col items-center justify-center space-y-4">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-400"></div>
                    <div className="text-center">
                      <h3 className="font-medium text-slate-200 text-sm uppercase tracking-wider">Running RAG Pipeline...</h3>
                      <p className="text-slate-400 text-xs mt-1 animate-pulse font-mono">Chunking document, generating embeddings, and querying Vector DB.</p>
                    </div>
                  </div>
                )}

                {uploadStatus === 'error' && (
                  <div className="py-10 flex flex-col items-center justify-center space-y-4">
                    <AlertTriangle className="w-10 h-10 text-rose-500" />
                    <div className="text-center">
                      <h3 className="font-medium text-slate-200 text-sm uppercase tracking-wider">Analysis Failed</h3>
                      <p className="text-rose-400 text-xs mt-1 font-mono">{errorMessage}</p>
                    </div>
                    <button 
                      onClick={() => setUploadStatus('idle')}
                      className="mt-4 px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs font-semibold transition"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {uploadStatus === 'complete' && (
                  <div className="space-y-4">
                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-5 flex items-start space-x-4">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">Analysis Complete</h3>
                        <p className="text-slate-300 text-sm">
                          {inputType === 'text' 
                            ? <span>Processed query via backend.</span>
                            : <span>Processed document via backend.</span>}
                        </p>
                        <button 
                          onClick={() => setUploadStatus('idle')}
                          className="mt-4 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold transition"
                        >
                          Run Another Audit
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-slate-900 border border-slate-700/50 rounded-lg p-4 font-mono text-xs overflow-hidden opacity-0 animate-[fadeIn_0.5s_ease-out_1s_forwards]">
                          <div className="text-slate-500 mb-2 flex justify-between items-center">
                            <span>$ curl -X POST http://127.0.0.1:8000/audit</span>
                            <span className="text-blue-400 font-sans font-bold text-[10px] uppercase tracking-wider">FastAPI JSON Response</span>
                          </div>
                          <div className="text-slate-300 whitespace-pre-wrap leading-relaxed border-l-2 border-blue-500/30 pl-3 py-1">
{JSON.stringify(analysisResult, null, 2)}
                          </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Pipeline Status Indicator */}
            <div className="bg-slate-800/50 rounded-lg border border-slate-700 p-5">
              <h2 className="text-[11px] uppercase tracking-wider font-bold text-slate-400 mb-5">Phase Connectivity</h2>
              <div className="space-y-4 flex flex-col relative before:absolute before:inset-0 before:ml-[15px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-px before:bg-gradient-to-b before:from-transparent before:via-slate-700 before:to-transparent">
                 
                <PhaseStep 
                  title="Phase 1: Ingestion" 
                  desc="PyMuPDF / pdf-parse active" 
                  status="completed" 
                />
                <PhaseStep 
                  title="Phase 2: Embedding" 
                  desc="Ready for Text Splitters" 
                  status={uploadStatus === 'analyzing' ? 'active' : (uploadStatus === 'complete' ? 'completed' : 'pending')} 
                />
                <PhaseStep 
                  title="Phase 3: Vector Store (database.py)" 
                  desc="Local ChromaDB instance" 
                  status={uploadStatus === 'analyzing' ? 'active' : (uploadStatus === 'complete' ? 'completed' : 'pending')} 
                />
                <PhaseStep 
                  title="Phase 4: Orchestrator" 
                  desc="LangChain Prompt Builder" 
                  status={uploadStatus === 'complete' ? 'completed' : 'pending'} 
                />
                <PhaseStep 
                  title="Phase 5: Analyst (LLM)" 
                  desc="Groq API / Llama-3-70b" 
                  status={uploadStatus === 'complete' ? 'completed' : 'pending'} 
                />
                <PhaseStep 
                  title="Phase 6: API & UI" 
                  desc="FastAPI / React Dashboard" 
                  status={uploadStatus === 'complete' ? 'completed' : 'pending'} 
                />
              </div>
            </div>

          </div>
          
          {/* Results Table that appears after analysis */}
          {uploadStatus === 'complete' && analysisResult?.documents && (
            <div className="bg-slate-800/50 rounded-lg border border-slate-700 overflow-hidden opacity-0 animate-[fadeIn_0.5s_ease-out_forwards]">
              <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900/30">
                <h2 className="text-sm font-medium text-slate-300">Analysis Results</h2>
                {analysisResult.matches > 0 && (
                  <span className="px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded text-[10px] font-bold uppercase tracking-wider">
                    {analysisResult.matches} {analysisResult.matches === 1 ? 'Match' : 'Matches'} Found
                  </span>
                )}
              </div>
              <div className="overflow-x-auto text-sm">
                <table className="w-full text-left whitespace-nowrap">
                  <thead className="bg-slate-900/50 text-slate-400 border-b border-slate-700 text-xs">
                    <tr>
                      <th className="px-6 py-3 font-medium uppercase tracking-wider text-[10px]">Document Context</th>
                      <th className="px-6 py-3 font-medium uppercase tracking-wider text-[10px]">Findings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700 text-slate-300">
                    {analysisResult.documents.map((doc: string, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-700/50 transition-colors border-b border-slate-700/50">
                        <td className="px-6 py-3 flex items-center font-medium text-slate-300 text-xs whitespace-normal align-top">
                          <FileText className="w-4 h-4 text-slate-500 mr-2 shrink-0 mt-0.5" />
                          {doc}
                        </td>
                        <td className="px-6 py-3 whitespace-normal align-top">
                          {idx === 0 && analysisResult.action_required ? (
                            <div>
                               <p className="font-bold text-amber-400 mb-1">Status: {analysisResult.compliance_status || 'ATTENTION REQUIRED'}</p>
                               <p className="text-slate-400 text-xs leading-relaxed">{analysisResult.action_required}</p>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No specific actions assigned in payload for this entry.</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

/* --- UI Subcomponents --- */

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <a href="#" className={`flex items-center gap-3 px-3 py-2 text-xs font-medium border-l-2 transition-colors ${active ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100' : 'border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'}`}>
      {icon}
      <span>{label}</span>
    </a>
  );
}

function MetricCard({ title, value, subtitle, icon }: { title: string, value: string, subtitle: string, icon: React.ReactNode }) {
  return (
    <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-2xl font-mono text-white">{value}</div>
          <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">{title}</p>
          <p className="text-[10px] text-slate-500 mt-2 flex items-center">
            {subtitle}
          </p>
        </div>
        <div className="p-2 bg-slate-900/50 rounded-lg border border-slate-700/50">
          {icon}
        </div>
      </div>
    </div>
  );
}

function PhaseStep({ title, desc, status }: { title: string, desc: string, status: 'completed' | 'active' | 'pending' }) {
  const isCompleted = status === 'completed';
  const isActive = status === 'active';
  
  return (
    <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
      <div className={`flex items-center justify-center w-7 h-7 rounded-full border-2 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-[calc(50%-0.5px)] shadow-sm transition-colors duration-300 z-10 ${isCompleted ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10' : isActive ? 'border-indigo-500 text-indigo-400 bg-indigo-500/20' : 'border-slate-600 text-slate-500 bg-slate-700/50'}`}>
        {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : isActive ? <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></div> : <Clock className="w-3.5 h-3.5" />}
      </div>
      <div className="w-[calc(100%-3rem)] md:w-[calc(50%-2rem)] p-3 rounded bg-slate-900/50 border border-slate-700 flex flex-col">
        <div className="flex items-center justify-between mb-0.5">
          <h3 className={`font-semibold text-xs ${isActive ? 'text-indigo-400' : isCompleted ? 'text-slate-300' : 'text-slate-500'}`}>{title}</h3>
        </div>
        <p className="text-[10px] text-slate-400 font-mono">{desc}</p>
      </div>
    </div>
  );
}

function TableRow({ doc, score, section }: { doc: string, score: string, section: string }) {
  return (
    <tr className="hover:bg-slate-700/50 transition-colors">
      <td className="px-6 py-3 flex items-center font-medium text-slate-300 text-xs">
        <FileText className="w-4 h-4 text-slate-500 mr-2" />
        {doc}
      </td>
      <td className="px-6 py-3">
        <div className="flex items-center space-x-2">
          <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500" style={{ width: `${parseFloat(score) * 100}%` }}></div>
          </div>
          <span className="text-xs font-mono text-slate-400">{score}</span>
        </div>
      </td>
      <td className="px-6 py-3">
        <span className="bg-amber-500/10 text-amber-500 px-2 py-1 rounded text-[10px] font-bold border border-amber-500/20 uppercase tracking-wider">
          {section}
        </span>
      </td>
      <td className="px-6 py-3 text-right">
        <button className="flex items-center justify-end w-full text-indigo-400 hover:text-indigo-300 font-medium text-xs transition-colors">
          View Detail <ChevronRight className="w-4 h-4 ml-0.5" />
        </button>
      </td>
    </tr>
  );
}
