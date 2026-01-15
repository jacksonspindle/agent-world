import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAgentStore } from "../stores/agentStore";
import { Terminal } from "./Terminal";

export function AgentPanel() {
  const panelOpen = useAgentStore((s) => s.panelOpen);
  const selectedAgentId = useAgentStore((s) => s.selectedAgentId);
  const agents = useAgentStore((s) => s.agents);
  const updateAgent = useAgentStore((s) => s.updateAgent);
  const setPanelOpen = useAgentStore((s) => s.setPanelOpen);

  const creatingPtyRef = useRef<Set<string>>(new Set());

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  // Create PTY session when agent is selected and doesn't have one
  useEffect(() => {
    if (!selectedAgent || selectedAgent.ptyId) return;
    if (creatingPtyRef.current.has(selectedAgent.id)) return;

    creatingPtyRef.current.add(selectedAgent.id);

    const createPty = async () => {
      try {
        updateAgent(selectedAgent.id, { status: "running" });
        const ptyId = await invoke<string>("pty_create", {
          shellCommand: null, // Will auto-detect claude or bash
          cwd: null,
        });
        updateAgent(selectedAgent.id, { ptyId });
      } catch (e) {
        console.error("Failed to create PTY:", e);
        updateAgent(selectedAgent.id, { status: "error" });
        creatingPtyRef.current.delete(selectedAgent.id);
      }
    };

    createPty();
  }, [selectedAgent?.id, selectedAgent?.ptyId, updateAgent]);

  if (!panelOpen || !selectedAgent) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        width: "45%",
        height: "100vh",
        backgroundColor: "#1e1e2e",
        borderLeft: "1px solid #313244",
        display: "flex",
        flexDirection: "column",
        zIndex: 100,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px",
          borderBottom: "1px solid #313244",
          backgroundColor: "#181825",
        }}
      >
        <div>
          <span style={{ color: "#cdd6f4", fontWeight: 600 }}>
            {selectedAgent.name}
          </span>
          <span
            style={{
              marginLeft: 12,
              padding: "2px 8px",
              borderRadius: 4,
              fontSize: 12,
              backgroundColor:
                selectedAgent.status === "running"
                  ? "#166534"
                  : selectedAgent.status === "error"
                    ? "#991b1b"
                    : "#374151",
              color: "#fff",
            }}
          >
            {selectedAgent.status.toUpperCase()}
          </span>
        </div>
        <button
          onClick={() => setPanelOpen(false)}
          style={{
            background: "none",
            border: "none",
            color: "#6c7086",
            fontSize: 20,
            cursor: "pointer",
            padding: "4px 8px",
          }}
        >
          &times;
        </button>
      </div>

      {/* Terminal */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        {selectedAgent.ptyId ? (
          <Terminal ptyId={selectedAgent.ptyId} />
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              color: "#6c7086",
            }}
          >
            Connecting...
          </div>
        )}
      </div>
    </div>
  );
}
