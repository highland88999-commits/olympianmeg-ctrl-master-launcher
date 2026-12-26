// FILE: app/agent-forge/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import MuseEngineChat from '@/components/muse/MuseEngineChat';

import { isOwnerEmail } from '@/lib/owner';
import OwnerPinBar, { ownerPinHeaders } from '@/components/owner/OwnerPinBar';

// Wraps (graphics package: agent-forge-graphics map). Art lands at
// public/textures/agent-forge/<id>.jpg; until it does, the dark overlay
// gradient alone renders exactly the old flat colours, so a missing file
// never breaks the console. Magenta in-world means "wrap me" — the brain
// tab's fuchsia panels are the wrap target, covered by the brain-panel art.
const wrapCover = (id: string) => ({
  backgroundImage: `linear-gradient(rgba(5,5,8,0.82), rgba(5,5,8,0.9)), url(/textures/agent-forge/${id}.jpg)`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});
const wrapTile = (id: string) => ({
  backgroundImage: `linear-gradient(rgba(5,5,8,0.88), rgba(5,5,8,0.94)), url(/textures/agent-forge/${id}.jpg)`,
  backgroundSize: '512px 512px',
  backgroundRepeat: 'repeat',
});

// Agent replies carry full realm links (guide duty) — render them tappable.
function renderLinkedText(text: string) {
  const parts = String(text).split(/(https?:\/\/[^\s)]+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} className="text-cyan-300 underline break-all">
        {part}
      </a>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

const INITIAL_CREATED_FILES = [
  'app/api/agents/command/route.ts',
  'app/api/brain/route.ts',
  'app/api/user-agents/route.ts',
  'app/agent-forge/page.tsx',
  'public/muse_provision_manifest.txt'
];

export default function AgentForgeAndBrainConsole() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'forge' | 'brain'>('forge');

  // --- PUBLIC USER AGENT FORGE STATE (Isolated per User Account) ---
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<any | null>(null);
  const [agentName, setAgentName] = useState('');
  const [agentRole, setAgentRole] = useState('');
  const [helpStyle, setHelpStyle] = useState('');
  const [creating, setCreating] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [forgeNotice, setForgeNotice] = useState('');
  const [signedOut, setSignedOut] = useState(false);
  const [loadError, setLoadError] = useState('');

  // --- OWNER-ONLY BRAIN & MUSE MANIFEST STATE (olympiannexus@gmail.com) ---
  const [brainSnapshot, setBrainSnapshot] = useState<any | null>(null);
  const [brainLoading, setBrainLoading] = useState(false);
  const [manifestText, setManifestText] = useState<string>(INITIAL_CREATED_FILES.join('\n'));
  const [newPathInput, setNewPathInput] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  const isMasterOwner = isOwnerEmail(session?.user?.email);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        // Not a dead end (Merlin, Dec 26 2026): say what this place
        // is and offer the doors, instead of a blank bounce home.
        setSignedOut(true);
        setMounted(true);
        return;
      }
      setSession(session);
      setMounted(true);
      fetchMyAgents(session.access_token);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) { setSession(null); setSignedOut(true); }
      else { setSession(session); setSignedOut(false); }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const fetchMyAgents = async (token: string) => {
    try {
      const res = await fetch('/api/user-agents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setLoadError(data.error || `Your agents could not be loaded (HTTP ${res.status}).`);
      } else {
        setLoadError('');
      }
      if (data.agents) {
        setAgents(data.agents);
        if (data.agents.length > 0 && !selectedAgent) {
          setSelectedAgent(data.agents[0]);
        }
      }
    } catch (e: any) {
      setLoadError(`Your agents could not be loaded (${e?.message || 'network error'}).`);
    }
  };

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentName.trim() || !agentRole.trim() || !helpStyle.trim() || !session) return;
    setCreating(true);

    try {
      const res = await fetch('/api/user-agents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          action: 'create_agent',
          agentName,
          agentRole,
          helpStyle
        })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setForgeNotice(data.error || `Agent could not be created (HTTP ${res.status}).`);
      } else if (data.warning) {
        setForgeNotice(data.warning);
      } else {
        setForgeNotice('');
      }
      if (data.agent) {
        const updated = [data.agent, ...agents];
        setAgents(updated);
        setSelectedAgent(data.agent);
        setAgentName('');
        setAgentRole('');
        setHelpStyle('');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || !selectedAgent || !session) return;
    const msg = chatInput;
    setChatInput('');
    setChatError('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/user-agents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          action: 'assist_user',
          agentId: selectedAgent.id,
          message: msg
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setChatError(data.error || `The agent could not answer (HTTP ${res.status}). Your message was not saved.`);
        setChatInput(msg);
      } else if (data.memory_log) {
        const updatedAgent = { ...selectedAgent, memory_log: data.memory_log };
        setSelectedAgent(updatedAgent);
        setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      }
    } catch (e: any) {
      setChatError(`The agent could not be reached (${e?.message || 'network error'}). Your message was not saved.`);
      setChatInput(msg);
    } finally {
      setChatLoading(false);
    }
  };

  const handleDeleteAgent = async (agent: any) => {
    if (!session || !agent) return;
    if (typeof window !== 'undefined' && !window.confirm(`Delete ${agent.agent_name}? Its memory goes with it.`)) return;
    try {
      const res = await fetch('/api/user-agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: 'delete_agent', agentId: agent.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setForgeNotice(data.error || `That agent could not be deleted (HTTP ${res.status}).`);
        return;
      }
      setAgents((prev) => prev.filter((a) => a.id !== agent.id));
      if (selectedAgent?.id === agent.id) setSelectedAgent(null);
      setForgeNotice(`${agent.agent_name} deleted.`);
    } catch (e: any) {
      setForgeNotice(`That agent could not be deleted (${e?.message || 'network error'}).`);
    }
  };

  // Take the agent with you: a plain-text card with its role, help
  // style, system prompt and memory — usable anywhere, not trapped
  // in this page (the dead-end fix).
  const exportAgentCard = (agent: any) => {
    if (!agent) return;
    const lines = [
      `AGENT: ${agent.agent_name}`,
      `ROLE: ${agent.agent_role}`,
      `HOW I ASK FOR HELP: ${agent.help_style}`,
      '',
      'SYSTEM PROMPT',
      agent.system_prompt || '(none saved)',
      '',
      'MEMORY',
      ...((agent.memory_log || []).map((m: any) => `${String(m.role || '').toUpperCase()}: ${m.text}`)),
    ];
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(agent.agent_name || 'agent').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-agent-card.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- MASTER OWNER FUNCTIONS (olympiannexus@gmail.com ONLY) ---
  const triggerBrainRead = async () => {
    if (!isMasterOwner || !session) return;
    setBrainLoading(true);
    setStatusBanner('READING SUPABASE SQL BRAIN & SYNCING FULL COPY TO APPLICATION...');

    try {
      // First ensure initial files are registered in the Muse manifest
      await fetch('/api/brain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`, ...ownerPinHeaders()
        },
        body: JSON.stringify({ filePaths: manifestText.split('\n').filter(Boolean) })
      });

      const res = await fetch('/api/brain', {
        headers: { Authorization: `Bearer ${session.access_token}`, ...ownerPinHeaders() }
      });
      const data = await res.json();
      setBrainSnapshot(data);

      // Store full copy in application state / localStorage for cross-module access
      localStorage.setItem('olympus_full_brain_copy', JSON.stringify(data));
      if (data.muse_manifest && data.muse_manifest.length > 0) {
        setManifestText(data.muse_manifest.join('\n'));
      }
      setStatusBanner('BRAIN SYNCHRONIZED. FULL COPY CACHED IN MAIN APPLICATION.');
    } catch (e: any) {
      setStatusBanner(`BRAIN SYNC ERROR: ${e.message}`);
    } finally {
      setBrainLoading(false);
    }
  };

  const handleAddFilePathToManifest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPathInput.trim() || !isMasterOwner || !session) return;

    const updatedLines = Array.from(
      new Set([...manifestText.split('\n').map(l => l.trim()).filter(Boolean), newPathInput.trim()])
    );
    setManifestText(updatedLines.join('\n'));
    setNewPathInput('');

    const res = await fetch('/api/brain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`, ...ownerPinHeaders()
      },
      body: JSON.stringify({ filePaths: updatedLines })
    });
    const data = await res.json();
    if (data.manifestTxtContent) {
      setManifestText(data.manifestTxtContent);
      setStatusBanner('MUSE PROVISION MANIFEST UPDATED.');
    }
  };

  const downloadMuseTxt = () => {
    const cleanContent = manifestText
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .join('\n') + '\n';
    const blob = new Blob([cleanContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'muse_provision_manifest.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadBrainCopyJson = () => {
    if (!brainSnapshot) return;
    const blob = new Blob([JSON.stringify(brainSnapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olympus_brain_full_copy_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!mounted) {
    return (
      <div className="w-full h-[100dvh] bg-[#050508] text-cyan-300 font-mono flex items-center justify-center" style={wrapCover('agent-forge-backdrop')}>
        <p className="text-xs tracking-[0.3em] uppercase">Warming the forge…</p>
      </div>
    );
  }
  if (signedOut || !session) {
    return (
      <div className="w-full min-h-[100dvh] bg-[#050508] text-white font-mono flex items-center justify-center p-6" style={wrapCover('agent-forge-backdrop')}>
        <div className="max-w-md w-full text-center border border-cyan-500/40 rounded-xl bg-black/70 p-6" style={wrapTile('agent-forge-roster-panel')}>
          <h1 className="text-lg font-black tracking-[0.2em] text-cyan-400 uppercase">Olympus // Agent Forge</h1>
          <p className="text-xs text-zinc-300 leading-relaxed mt-3">
            Forge a private agent bound to your account: name it, give it a role,
            tell it how you ask for help — then talk to it here, export its card,
            and take it anywhere. Sign in first so your agents are yours alone.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-5">
            <button onClick={() => router.push('/profile')} className="px-5 py-3 text-xs font-bold tracking-widest uppercase bg-cyan-400 text-black rounded hover:bg-white">Sign in</button>
            <button onClick={() => router.push('/agent-engine')} className="px-5 py-3 text-xs font-bold tracking-widest uppercase border border-cyan-400 text-cyan-300 rounded hover:bg-cyan-400 hover:text-black">Agent Engine</button>
            <button onClick={() => router.push('/')} className="px-5 py-3 text-xs font-bold tracking-widest uppercase border border-zinc-600 text-zinc-300 rounded hover:text-white">Back to Olympus</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full h-[100dvh] bg-[#050508] text-white font-mono flex flex-col overflow-x-hidden overflow-y-hidden select-none" style={wrapCover('agent-forge-backdrop')}>
      {/* TOP HEADER BAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4 bg-zinc-950/90 border-b border-cyan-500/30 z-20 min-w-0" style={wrapCover('agent-forge-header-banner')}>
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 min-w-0 max-w-full">
          <span className="text-sm sm:text-lg font-black tracking-[0.12em] sm:tracking-[0.25em] text-cyan-400 uppercase break-words">
            OLYMPUS // AGENT FORGE
          </span>
          <span className="text-[10px] px-2.5 py-1 rounded bg-cyan-500/10 border border-cyan-500/40 text-cyan-300 max-w-full truncate">
            NODE: {session.user.email}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
          <button
            onClick={() => setActiveTab('forge')}
            className={`flex-1 sm:flex-none min-w-0 px-2 sm:px-4 py-2 text-[10px] sm:text-xs font-bold tracking-widest uppercase rounded border transition-all ${
              activeTab === 'forge'
                ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_15px_rgba(0,255,255,0.4)]'
                : 'bg-black/60 text-zinc-400 border-zinc-700 hover:text-white'
            }`}
          >
            PRIVATE AGENT GENERATOR
          </button>

          {/* Owner gate: either of Merlin's accounts; brain API also PIN-locked */}
          {isMasterOwner && (
            <button
              onClick={() => setActiveTab('brain')}
              className={`flex-1 sm:flex-none min-w-0 px-2 sm:px-4 py-2 text-[10px] sm:text-xs font-bold tracking-widest uppercase rounded border transition-all ${
                activeTab === 'brain'
                  ? 'bg-fuchsia-500 text-black border-fuchsia-400 shadow-[0_0_20px_rgba(255,0,255,0.5)]'
                  : 'bg-fuchsia-950/30 text-fuchsia-400 border-fuchsia-500/50 hover:bg-fuchsia-500/20'
              }`}
            >
              ⚡ MASTER BRAIN & MUSE (.TXT)
            </button>
          )}

          <button
            onClick={() => router.push('/')}
            className="flex-1 sm:flex-none min-w-0 px-2 sm:px-4 py-2 text-[10px] sm:text-xs font-bold tracking-widest text-zinc-400 uppercase border rounded bg-black/80 border-zinc-700 hover:text-red-400 hover:border-red-400"
          >
            EXIT HUB
          </button>
        </div>
      </header>

      {/* =====================================================================
          TAB 1: UNIVERSAL PRIVATE AGENT GENERATOR (OPEN TO EVERY USER)
         ===================================================================== */}
      {activeTab === 'forge' && (
        <div className="flex-1 min-h-0 min-w-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden overflow-x-hidden">
          {/* LEFT COLUMN: CREATE & SELECT PRIVATE AGENTS */}
          <div className="lg:col-span-4 min-w-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-950/60 p-3 sm:p-6 flex flex-col gap-4 sm:gap-6 lg:overflow-y-auto custom-scrollbar" style={wrapTile('agent-forge-roster-panel')}>
            <form onSubmit={handleCreateAgent} className="flex flex-col gap-3 p-4 rounded-xl bg-black/60 border border-cyan-500/30">
              <div className="text-xs font-bold tracking-widest text-cyan-400 uppercase border-b border-zinc-800 pb-2">
                + Synthesize Personal Agent
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Every agent you create is strictly private and bound to your account. Tell it how you ask for help, and it will adapt to your workflow.
              </p>

              <input
                type="text"
                placeholder="Agent Callsign (e.g., Hephaestus, Navigator)"
                value={agentName}
                onChange={e => setAgentName(e.target.value)}
                required
                className="w-full p-2.5 text-base sm:text-xs bg-zinc-950 border border-zinc-700 rounded text-white focus:border-cyan-400 outline-none"
              />

              <input
                type="text"
                placeholder="Primary Role (e.g., Code Debugger, Lore Architect)"
                value={agentRole}
                onChange={e => setAgentRole(e.target.value)}
                required
                className="w-full p-2.5 text-base sm:text-xs bg-zinc-950 border border-zinc-700 rounded text-white focus:border-cyan-400 outline-none"
              />

              <textarea
                rows={3}
                placeholder="How do you ask for help? (e.g., 'Give me full files only with zero fluff', 'Walk me through step-by-step')"
                value={helpStyle}
                onChange={e => setHelpStyle(e.target.value)}
                required
                className="w-full p-2.5 text-base sm:text-xs bg-zinc-950 border border-zinc-700 rounded text-white focus:border-cyan-400 outline-none resize-none"
              />

              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 text-xs font-bold tracking-widest uppercase bg-cyan-500/20 border border-cyan-400 text-cyan-300 rounded hover:bg-cyan-400 hover:text-black transition-all"
              >
                {creating ? 'SYNTHESIZING MATRIX...' : 'SPAWN PRIVATE AGENT'}
              </button>
            </form>

            {loadError && (
              <div className="text-[11px] leading-relaxed text-red-200 bg-red-950/40 border border-red-500/40 rounded p-3 break-words" role="alert">
                {loadError}
              </div>
            )}
            {forgeNotice && (
              <div className="text-[11px] leading-relaxed text-amber-200 bg-amber-950/40 border border-amber-500/40 rounded p-3 break-words">
                {forgeNotice}
              </div>
            )}

            {/* USER'S PRIVATE AGENT ROSTER */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] tracking-widest text-zinc-500 uppercase">
                YOUR PRIVATE AGENTS ({agents.length})
              </span>
              {agents.length === 0 && (
                <div className="text-xs text-zinc-600 italic p-4 border border-dashed border-zinc-800 rounded text-center">
                  No personal agents spawned yet.
                </div>
              )}
              {agents.map(ag => (
                <div
                  key={ag.id}
                  onClick={() => setSelectedAgent(ag)}
                  style={wrapTile('agent-forge-agent-card')}
                  className={`p-3 rounded-lg border cursor-pointer transition-all min-w-0 ${
                    selectedAgent?.id === ag.id
                      ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_15px_rgba(0,255,255,0.15)]'
                      : 'bg-black/40 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex flex-wrap justify-between items-center gap-x-2 min-w-0">
                    <span className="text-sm font-bold text-white uppercase break-words min-w-0">{ag.agent_name}</span>
                    <span className="text-[10px] text-cyan-400 uppercase break-words min-w-0">{ag.agent_role}</span>
                  </div>
                  <p className="text-[10px] text-zinc-400 mt-1 truncate">
                    Style: &ldquo;{ag.help_style}&rdquo;
                  </p>
                  <div className="flex gap-2 mt-2">
                    <button type="button" onClick={(e) => { e.stopPropagation(); exportAgentCard(ag); }}
                      className="px-3 py-1.5 text-[10px] font-bold tracking-widest uppercase border border-cyan-500/50 text-cyan-300 rounded hover:bg-cyan-400 hover:text-black">
                      Export card
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteAgent(ag); }}
                      className="px-3 py-1.5 text-[10px] font-bold tracking-widest uppercase border border-red-500/50 text-red-300 rounded hover:bg-red-500 hover:text-white">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: ACTIVE PRIVATE AGENT CONSOLE */}
          <div className="lg:col-span-8 min-w-0 min-h-[75dvh] lg:min-h-0 flex flex-col bg-[#030306] overflow-hidden" style={wrapTile('agent-forge-console-panel')}>
            {selectedAgent ? (
              <>
                <div className="p-3 sm:p-4 bg-zinc-950/80 border-b border-zinc-800 flex flex-wrap justify-between items-center gap-2 min-w-0">
                  <div>
                    <h2 className="text-sm font-bold text-cyan-400 uppercase tracking-widest break-words">
                      {selectedAgent.agent_name} // {selectedAgent.agent_role}
                    </h2>
                    <p className="text-[10px] text-zinc-400 mt-0.5 break-words">
                      CALIBRATED TO YOUR STYLE: {selectedAgent.help_style}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-h-0 min-w-0 p-3 pr-[4.75rem] sm:p-6 sm:pr-[4.75rem] overflow-y-auto overflow-x-hidden custom-scrollbar flex flex-col gap-4">
                  {(selectedAgent.memory_log || []).length === 0 && (
                    <div className="m-auto text-center max-w-md w-full p-4 sm:p-6 border border-zinc-800/80 rounded-xl bg-zinc-950/40" style={wrapCover('agent-forge-empty-emblem')}>
                      <div className="text-xs text-cyan-400 uppercase tracking-widest mb-2">
                        {selectedAgent.agent_name} ONLINE
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        This agent instance is private to your account and pre-configured to help you the exact way you ask. Transmit your request below.
                      </p>
                    </div>
                  )}

                  {(selectedAgent.memory_log || []).map((entry: any, i: number) => (
                    <div
                      key={i}
                      className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[85%] min-w-0 p-3 sm:p-4 rounded-xl text-xs leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                          entry.role === 'user'
                            ? 'bg-cyan-950/40 border border-cyan-500/40 text-cyan-100'
                            : 'bg-zinc-900/90 border border-zinc-700 text-zinc-200'
                        }`}
                      >
                        {renderLinkedText(entry.text)}
                      </div>
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="text-xs text-cyan-400 animate-pulse tracking-widest">
                      {selectedAgent.agent_name.toUpperCase()} IS SYNTHESIZING...
                    </div>
                  )}
                </div>

                {chatError && (
                  <div className="mx-3 sm:mx-4 mb-2 text-[11px] leading-relaxed text-red-200 bg-red-950/40 border border-red-500/40 rounded p-3 break-words">
                    {chatError}
                  </div>
                )}
                <div className="p-3 pr-[4.75rem] sm:p-4 sm:pr-[4.75rem] bg-zinc-950 border-t border-zinc-800 flex gap-2 sm:gap-3 min-w-0">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                    placeholder={`Ask ${selectedAgent.agent_name} for help...`}
                    className="flex-1 min-w-0 p-3 text-base sm:text-xs bg-black border border-zinc-700 rounded-lg text-white focus:border-cyan-400 outline-none"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={chatLoading}
                    className="shrink-0 px-4 sm:px-6 py-3 text-xs font-bold tracking-widest uppercase bg-cyan-400 text-black rounded-lg hover:bg-white transition-all"
                  >
                    TRANSMIT
                  </button>
                </div>
              </>
            ) : (
              <div className="m-auto text-center text-xs text-zinc-400 p-6 max-w-md" style={wrapCover('agent-forge-empty-emblem')}>
                <p>Spawn or select a personal agent on the left to begin. Your agent
                lives on your account, answers here in the style you taught it, and
                its card exports so it can work anywhere.</p>
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  <button type="button" onClick={() => router.push('/agent-engine')} className="px-4 py-2 text-[10px] font-bold tracking-widest uppercase border border-cyan-500/50 text-cyan-300 rounded hover:bg-cyan-400 hover:text-black">Agent Engine</button>
                  <button type="button" onClick={() => router.push('/ares')} className="px-4 py-2 text-[10px] font-bold tracking-widest uppercase border border-zinc-600 text-zinc-300 rounded hover:text-white">Ares</button>
                  <button type="button" onClick={() => router.push('/profile')} className="px-4 py-2 text-[10px] font-bold tracking-widest uppercase border border-zinc-600 text-zinc-300 rounded hover:text-white">Your profile</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MASTER BRAIN READER & MUSE MANIFEST (STRICTLY OLYMPIANNEXUS@GMAIL.COM)
         ===================================================================== */}
      {activeTab === 'brain' && isMasterOwner && (
        <div className="flex-1 min-h-0 flex flex-col">
        <div className="px-4 pt-3"><OwnerPinBar label="Brain PIN lock" /></div>
        <div className="flex-1 min-h-0 min-w-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden overflow-x-hidden p-3 sm:p-6 gap-3 sm:gap-6 bg-[#040208]">
          {/* LEFT: SUPABASE SQL BRAIN READER */}
          <div className="lg:col-span-7 min-w-0 min-h-[60dvh] lg:min-h-0 flex flex-col border border-fuchsia-500/40 rounded-xl bg-zinc-950/80 p-3 sm:p-5 overflow-hidden" style={wrapTile('agent-forge-brain-panel')}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-sm font-black tracking-widest text-fuchsia-400 uppercase">
                  SUPABASE SQL BRAIN READER
                </h2>
                <p className="text-[10px] text-zinc-400">
                  OWNER VERIFIED: {session.user.email}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 min-w-0">
                <button
                  onClick={triggerBrainRead}
                  disabled={brainLoading}
                  className="px-3 sm:px-4 py-2 text-[10px] sm:text-xs font-bold tracking-widest uppercase bg-fuchsia-500 text-black rounded hover:bg-white transition-all"
                >
                  {brainLoading ? 'READING BRAIN...' : '⚡ READ BRAIN & SYNC COPY'}
                </button>
                {brainSnapshot && (
                  <button
                    onClick={downloadBrainCopyJson}
                    className="px-3 py-2 text-[10px] sm:text-xs font-bold tracking-widest uppercase border border-cyan-400 text-cyan-400 rounded hover:bg-cyan-400 hover:text-black transition-all"
                  >
                    DOWNLOAD BRAIN (.JSON)
                  </button>
                )}
              </div>
            </div>

            {statusBanner && (
              <div className="my-3 px-3 py-2 text-[11px] bg-fuchsia-950/40 border border-fuchsia-500/40 text-fuchsia-200 rounded">
                {statusBanner}
              </div>
            )}

            <div className="flex-1 min-h-0 min-w-0 mt-3 bg-black/90 border border-zinc-800 rounded-lg p-3 sm:p-4 overflow-y-auto overflow-x-hidden custom-scrollbar font-mono text-[11px] text-emerald-400">
              {brainSnapshot ? (
                <pre className="whitespace-pre-wrap break-words">
                  {JSON.stringify(brainSnapshot, null, 2)}
                </pre>
              ) : (
                <div className="h-full flex items-center justify-center text-zinc-500 text-center">
                  Click [READ BRAIN & SYNC COPY] to pull the full Supabase schema and table states back into the main application.
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: MUSE PROVISION FILE MANIFEST (.TXT) */}
          <div className="lg:col-span-5 min-w-0 min-h-[60dvh] lg:min-h-0 flex flex-col border border-cyan-500/40 rounded-xl bg-zinc-950/80 p-3 sm:p-5 overflow-hidden" style={wrapTile('agent-forge-manifest-panel')}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4 min-w-0">
              <div>
                <h2 className="text-sm font-black tracking-widest text-cyan-400 uppercase">
                  MUSE PROVISION MANIFEST (.TXT)
                </h2>
                <p className="text-[10px] text-zinc-400">
                  One full file path per line for instant Muse ingestion
                </p>
              </div>
              <button
                onClick={downloadMuseTxt}
                className="px-3 sm:px-4 py-2 text-[10px] sm:text-xs font-bold tracking-widest uppercase bg-cyan-400 text-black rounded hover:bg-white transition-all"
              >
                DOWNLOAD .TXT
              </button>
            </div>

            <form onSubmit={handleAddFilePathToManifest} className="flex gap-2 my-3 min-w-0">
              <input
                type="text"
                placeholder="e.g., app/components/EarthConsole.tsx"
                value={newPathInput}
                onChange={e => setNewPathInput(e.target.value)}
                className="flex-1 min-w-0 p-2.5 text-base sm:text-xs bg-black border border-zinc-700 rounded text-white focus:border-cyan-400 outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold uppercase border border-cyan-400 text-cyan-400 rounded hover:bg-cyan-400 hover:text-black transition-all"
              >
                + LOG PATH
              </button>
            </form>

            <textarea
              value={manifestText}
              onChange={e => setManifestText(e.target.value)}
              className="flex-1 min-h-[40dvh] lg:min-h-0 w-full min-w-0 bg-black/90 border border-zinc-800 rounded-lg p-3 sm:p-4 font-mono text-base sm:text-xs text-cyan-300 leading-relaxed outline-none resize-none custom-scrollbar"
            />
          </div>
        </div>
        </div>
      )}
      <MuseEngineChat
        engine="agent-forge"
        title="Agent Forge"
        context={{ activeTab, agentCount: agents.length, selectedAgent: selectedAgent?.agent_name ?? null }}
        accent="#6366f1"
      />
    </div>
  );
}
