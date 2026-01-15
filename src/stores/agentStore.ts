import { create } from "zustand";

export type AgentStatus = "idle" | "running" | "error";

export interface Agent {
  id: string;
  ptyId: string | null;
  name: string;
  status: AgentStatus;
  position: [number, number, number];
  targetPosition: [number, number, number];
}

interface AgentStore {
  agents: Agent[];
  selectedAgentId: string | null;
  panelOpen: boolean;

  addAgent: (agent: Agent) => void;
  removeAgent: (id: string) => void;
  updateAgent: (id: string, updates: Partial<Agent>) => void;
  setSelectedAgent: (id: string | null) => void;
  setPanelOpen: (open: boolean) => void;
  moveAgentTo: (id: string, target: [number, number, number]) => void;
}

export const useAgentStore = create<AgentStore>((set) => ({
  agents: [],
  selectedAgentId: null,
  panelOpen: false,

  addAgent: (agent) =>
    set((state) => ({
      agents: [...state.agents, agent],
    })),

  removeAgent: (id) =>
    set((state) => ({
      agents: state.agents.filter((a) => a.id !== id),
      selectedAgentId: state.selectedAgentId === id ? null : state.selectedAgentId,
    })),

  updateAgent: (id, updates) =>
    set((state) => ({
      agents: state.agents.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    })),

  setSelectedAgent: (id) => set({ selectedAgentId: id }),

  setPanelOpen: (open) => set({ panelOpen: open }),

  moveAgentTo: (id, target) =>
    set((state) => ({
      agents: state.agents.map((a) =>
        a.id === id ? { ...a, targetPosition: target } : a
      ),
    })),
}));
