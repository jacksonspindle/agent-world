import { useEffect } from "react";
import { Scene } from "./components/Scene";
import { AgentPanel } from "./components/AgentPanel";
import { useAgentStore, Agent } from "./stores/agentStore";
import { v4 as uuidv4 } from "./lib/uuid";

function App() {
  const agents = useAgentStore((s) => s.agents);
  const addAgent = useAgentStore((s) => s.addAgent);
  const panelOpen = useAgentStore((s) => s.panelOpen);

  // Create initial agent on mount
  useEffect(() => {
    if (agents.length === 0) {
      const initialAgent: Agent = {
        id: uuidv4(),
        ptyId: null,
        name: "Agent 1",
        status: "idle",
        position: [0, 0, 0],
        targetPosition: [0, 0, 0],
      };
      addAgent(initialAgent);
    }
  }, [agents.length, addAgent]);

  const handleSpawnAgent = () => {
    const agentNum = agents.length + 1;
    const newAgent: Agent = {
      id: uuidv4(),
      ptyId: null,
      name: `Agent ${agentNum}`,
      status: "idle",
      position: [2 * agentNum, 0, 0],
      targetPosition: [2 * agentNum, 0, 0],
    };
    addAgent(newAgent);
  };

  return (
    <div style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
      {/* 3D Scene */}
      <div
        style={{
          width: panelOpen ? "55%" : "100%",
          height: "100%",
          transition: "width 0.3s ease",
        }}
      >
        <Scene />
      </div>

      {/* Spawn button */}
      <button
        onClick={handleSpawnAgent}
        style={{
          position: "fixed",
          top: 16,
          left: 16,
          padding: "10px 20px",
          backgroundColor: "#6366f1",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 600,
          cursor: "pointer",
          zIndex: 50,
          boxShadow: "0 2px 8px rgba(99, 102, 241, 0.4)",
        }}
      >
        + Spawn Agent
      </button>

      {/* Instructions */}
      <div
        style={{
          position: "fixed",
          bottom: 16,
          left: 16,
          padding: "12px 16px",
          backgroundColor: "rgba(30, 30, 46, 0.9)",
          color: "#a6adc8",
          borderRadius: 8,
          fontSize: 13,
          zIndex: 50,
          maxWidth: 300,
        }}
      >
        <div style={{ marginBottom: 4 }}>
          <strong style={{ color: "#cdd6f4" }}>Controls:</strong>
        </div>
        <div>Click floor to move agent</div>
        <div>Click agent to open terminal</div>
        <div>Drag to rotate view</div>
      </div>

      {/* Agent Panel */}
      <AgentPanel />
    </div>
  );
}

export default App;
