import { memo, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import { useAgentStore } from "../stores/agentStore";
import { Avatar } from "./Avatar";

// Memoized floor material
const floorMaterial = new THREE.MeshStandardMaterial({
  color: "#1a1a2e",
  transparent: true,
  opacity: 0.8,
});

const Floor = memo(function Floor() {
  const moveAgentTo = useAgentStore((s) => s.moveAgentTo);
  const getAgentToMove = useCallback(() => {
    const state = useAgentStore.getState();
    return state.selectedAgentId
      ? state.agents.find((a) => a.id === state.selectedAgentId)
      : state.agents[0];
  }, []);

  const handleFloorClick = useCallback(
    (e: THREE.Event) => {
      const agentToMove = getAgentToMove();
      if (agentToMove && e.point) {
        moveAgentTo(agentToMove.id, [e.point.x, 0, e.point.z]);
      }
    },
    [moveAgentTo, getAgentToMove]
  );

  return (
    <>
      {/* Clickable floor plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        onClick={handleFloorClick}
        material={floorMaterial}
      >
        <planeGeometry args={[50, 50]} />
      </mesh>

      {/* Visual grid */}
      <Grid
        position={[0, 0, 0]}
        args={[50, 50]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#3f3f5a"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#5a5a7a"
        fadeDistance={30}
        fadeStrength={1}
        infiniteGrid={false}
      />
    </>
  );
});

const Lights = memo(function Lights() {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 15, 10]} intensity={1} />
      <pointLight position={[-10, 10, -10]} intensity={0.5} />
    </>
  );
});

// Only subscribe to agent IDs for the list, not full agent objects
function Avatars() {
  const agents = useAgentStore((s) => s.agents);

  return (
    <>
      {agents.map((agent) => (
        <Avatar key={agent.id} agent={agent} />
      ))}
    </>
  );
}

export function Scene() {
  return (
    <Canvas
      camera={{ position: [8, 8, 8], fov: 50 }}
      style={{ background: "#0f0f1a" }}
      dpr={[1, 1.5]} // Limit pixel ratio for performance
    >
      <Lights />
      <Floor />
      <Avatars />
      <OrbitControls
        makeDefault
        maxPolarAngle={Math.PI / 2.2}
        minDistance={5}
        maxDistance={30}
      />
    </Canvas>
  );
}
