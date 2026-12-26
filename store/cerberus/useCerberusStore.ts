import { create } from 'zustand'
import { supabase } from '@/lib/cerberus/supabase'

export interface WebNode {
  id: string;
  name: string;
  url: string;
  position: [number, number, number];
  saved: boolean;
  isCluster: boolean;
  clusterId: string | null; 
}

interface CerberusState {
  session: any;
  nodes: WebNode[];
  storageMode: 'device' | 'cloud';
  notice: string;
  openFrames: string[]; 
  activeFrameId: string | null; 
  
  currentClusterId: string | null; 
  cameraDistance: number;
  isZoomModeActive: boolean;

  setSession: (session: any) => void;
  fetchUserNodes: () => Promise<void>;
  
  addNode: (name: string, url: string, isCluster?: boolean) => Promise<void>;
  updateNode: (id: string, name: string, url: string, clusterId: string | null) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;

  enterCluster: (id: string) => void;
  exitCluster: () => void;
  
  openFrame: (id: string) => void;
  closeFrame: (id: string) => void;
  minimizeFrame: () => void;
  nextFrame: () => void;
  prevFrame: () => void;
  resetToMap: () => void; 
  
  setCameraDistance: (distance: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  toggleZoomMode: () => void;
}

// Local-first (Dec 26 2026): nodes live on this device so Cerberus
// works end-to-end with no table; when signed in, the cloud table
// is tried and, if it answers, becomes the source. Honest label in
// the HUD says which one is holding your nodes.
const LOCAL_KEY = 'cerberus-nodes-v1';
function loadLocalNodes(): WebNode[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) return parsed;
  } catch { /* storage unavailable */ }
  return [
    { id: 'seed-olympus-core', name: 'Olympus Core', url: '', position: [-5, 2, 4], saved: true, isCluster: true, clusterId: null },
    { id: 'seed-media-sector', name: 'Media Sector', url: '', position: [6, -3, -2], saved: true, isCluster: true, clusterId: null },
    { id: 'seed-olympus', name: 'Olympus', url: 'https://olympusverse.com', position: [0, 6, -4], saved: true, isCluster: false, clusterId: null },
  ];
}
function saveLocalNodes(nodes: WebNode[]) {
  try { window.localStorage.setItem(LOCAL_KEY, JSON.stringify(nodes)); } catch { /* best effort */ }
}
let localSeq = 0;
function localId() {
  localSeq += 1;
  return `local-${Date.now()}-${localSeq}`;
}

export const useCerberusStore = create<CerberusState>((set, get) => ({
  session: null,
  nodes: [],
  storageMode: 'device',
  notice: '',
  openFrames: [],
  activeFrameId: null,
  currentClusterId: null,
  cameraDistance: 25,
  isZoomModeActive: false,

  setSession: (session) => set({ session }),

  fetchUserNodes: async () => {
    const { session } = get();
    const local = loadLocalNodes();
    set({ nodes: local, storageMode: 'device', notice: 'Nodes saved on this device.' });
    saveLocalNodes(local);
    if (!session?.user) return;
    try {
      const { data, error } = await supabase.from('cerberus_nodes').select('*').eq('user_id', session.user.id);
      if (error) {
        set({ notice: 'Nodes saved on this device — cloud table not answering.' });
        return;
      }
      if (data && data.length > 0) {
        const mappedNodes: WebNode[] = data.map((dbNode: any) => ({
          id: dbNode.id,
          name: dbNode.name,
          url: dbNode.url,
          position: [dbNode.pos_x, dbNode.pos_y, dbNode.pos_z],
          saved: dbNode.saved,
          isCluster: dbNode.is_cluster,
          clusterId: dbNode.cluster_id
        }));
        const uniqueNodes = Array.from(new Map(mappedNodes.map(item => [item.name, item])).values());
        set({ nodes: uniqueNodes, storageMode: 'cloud', notice: 'Nodes synced to your account.' });
      }
    } catch {
      set({ notice: 'Nodes saved on this device — cloud table not answering.' });
    }
  },

  addNode: async (name, url, isCluster = false) => {
    const { session, nodes, currentClusterId, storageMode } = get();
    const index = nodes.length + 1;
    const phi = index * 137.5 * (Math.PI / 180);
    const radius = 8 + (index * 1.5);
    const y = ((index % 5) - 2) * 3;
    const pos: [number, number, number] = [Math.cos(phi) * radius, y, Math.sin(phi) * radius];
    if (storageMode === 'cloud' && session?.user) {
      const { data, error } = await supabase.from('cerberus_nodes').insert({
        user_id: session.user.id, name, url,
        pos_x: pos[0], pos_y: pos[1], pos_z: pos[2],
        saved: true, is_cluster: isCluster, cluster_id: currentClusterId
      }).select().single();
      if (data && !error) {
        set({ nodes: [...nodes, { id: data.id, name: data.name, url: data.url, position: [data.pos_x, data.pos_y, data.pos_z], saved: data.saved, isCluster: data.is_cluster, clusterId: data.cluster_id }] });
        return;
      }
      set({ storageMode: 'device', notice: 'Cloud stopped answering — nodes saved on this device.' });
    }
    const node: WebNode = { id: localId(), name, url, position: pos, saved: true, isCluster, clusterId: currentClusterId };
    const next = [...get().nodes, node];
    saveLocalNodes(next);
    set({ nodes: next });
  },

  updateNode: async (id, name, url, clusterId) => {
    const { session, nodes, storageMode } = get();
    const next = nodes.map(n => n.id === id ? { ...n, name, url, clusterId } : n);
    set({ nodes: next });
    if (storageMode === 'cloud' && session?.user) {
      const { error } = await supabase.from('cerberus_nodes').update({ name, url, cluster_id: clusterId }).eq('id', id);
      if (error) set({ storageMode: 'device', notice: 'Cloud stopped answering — nodes saved on this device.' });
    } else {
      saveLocalNodes(next);
    }
  },

  deleteNode: async (id) => {
    const { session, nodes, openFrames, activeFrameId, storageMode } = get();
    const nodeToDelete = nodes.find(n => n.id === id);
    const next = nodes.filter(n => n.id !== id).map(n => n.clusterId === id ? { ...n, clusterId: null } : n);
    set({
      nodes: next,
      openFrames: openFrames.filter(f => f !== id),
      activeFrameId: activeFrameId === id ? null : activeFrameId
    });
    if (storageMode === 'cloud' && session?.user) {
      if (nodeToDelete?.isCluster) {
        await supabase.from('cerberus_nodes').update({ cluster_id: null }).eq('cluster_id', id);
      }
      const { error } = await supabase.from('cerberus_nodes').delete().eq('id', id);
      if (error) set({ storageMode: 'device', notice: 'Cloud stopped answering — nodes saved on this device.' });
    } else {
      saveLocalNodes(next);
    }
  },

  enterCluster: (id) => set({ currentClusterId: id, cameraDistance: 15 }),
  exitCluster: () => set({ currentClusterId: null, cameraDistance: 25 }),

  openFrame: (id) => {
    const { openFrames } = get();
    if (!openFrames.includes(id)) {
      set({ openFrames: [...openFrames, id], activeFrameId: id });
    } else {
      set({ activeFrameId: id });
    }
  },

  closeFrame: (id) => {
    const { openFrames, activeFrameId } = get();
    const newFrames = openFrames.filter(f => f !== id);
    set({ 
      openFrames: newFrames, 
      activeFrameId: activeFrameId === id ? (newFrames[newFrames.length - 1] || null) : activeFrameId 
    });
  },

  minimizeFrame: () => set({ activeFrameId: null }),

  resetToMap: () => set({ activeFrameId: null, currentClusterId: null, cameraDistance: 25 }),

  nextFrame: () => {
    const { openFrames, activeFrameId } = get();
    if (openFrames.length === 0) return;
    const currentIndex = openFrames.indexOf(activeFrameId as string);
    const nextIndex = (currentIndex + 1) % openFrames.length;
    set({ activeFrameId: openFrames[nextIndex] });
  },

  prevFrame: () => {
    const { openFrames, activeFrameId } = get();
    if (openFrames.length === 0) return;
    const currentIndex = openFrames.indexOf(activeFrameId as string);
    const prevIndex = (currentIndex - 1 + openFrames.length) % openFrames.length;
    set({ activeFrameId: openFrames[prevIndex] });
  },

  setCameraDistance: (cameraDistance) => set({ cameraDistance }),
  zoomIn: () => set((s) => ({ cameraDistance: Math.max(8, s.cameraDistance - 5) })),
  zoomOut: () => set((s) => ({ cameraDistance: Math.min(100, s.cameraDistance + 5) })),
  toggleZoomMode: () => set((s) => ({ isZoomModeActive: !s.isZoomModeActive })),
}))


