import { useRef, useMemo, memo } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { Agent, useAgentStore } from "../stores/agentStore";

interface AvatarProps {
  agent: Agent;
}

// Memoize materials to prevent re-creation
const bodyMaterial = new THREE.MeshStandardMaterial({ color: "#6366f1" });
const headMaterial = new THREE.MeshStandardMaterial({ color: "#f0abfc" });
const legMaterial = new THREE.MeshStandardMaterial({ color: "#4f46e5" });

function AvatarComponent({ agent }: AvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const isMovingRef = useRef(false);
  const targetRef = useRef(new THREE.Vector3(...agent.targetPosition));

  // Update target ref when prop changes
  targetRef.current.set(...agent.targetPosition);

  // Get store actions once, not on every render
  const setSelectedAgent = useAgentStore((s) => s.setSelectedAgent);
  const setPanelOpen = useAgentStore((s) => s.setPanelOpen);

  // Animate movement - NO store updates during animation
  useFrame(() => {
    if (!groupRef.current) return;

    const current = groupRef.current.position;
    const target = targetRef.current;
    const distance = current.distanceTo(target);

    if (distance > 0.05) {
      isMovingRef.current = true;
      const direction = target.clone().sub(current).normalize();
      const speed = 0.08; // Slightly faster
      current.add(direction.multiplyScalar(Math.min(speed, distance)));
    } else if (isMovingRef.current) {
      // Snap to target when close enough
      current.copy(target);
      isMovingRef.current = false;
    }
  });

  const handleClick = (e: THREE.Event) => {
    e.stopPropagation();
    setSelectedAgent(agent.id);
    setPanelOpen(true);
  };

  const statusColor = useMemo(() => {
    return agent.status === "running"
      ? "#4ade80"
      : agent.status === "error"
        ? "#f87171"
        : "#94a3b8";
  }, [agent.status]);

  return (
    <group ref={groupRef} position={agent.position}>
      {/* Status label above avatar */}
      <Text
        position={[0, 2.2, 0]}
        fontSize={0.25}
        color={statusColor}
        anchorX="center"
        anchorY="middle"
      >
        {agent.name}
      </Text>
      <Text
        position={[0, 1.9, 0]}
        fontSize={0.18}
        color={statusColor}
        anchorX="center"
        anchorY="middle"
      >
        {agent.status.toUpperCase()}
      </Text>

      {/* Clickable hitbox */}
      <mesh
        position={[0, 1, 0]}
        onClick={handleClick}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "default")}
      >
        <boxGeometry args={[0.8, 2, 0.5]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Body - using shared materials */}
      <group>
        {/* Torso */}
        <mesh position={[0, 1, 0]} material={bodyMaterial}>
          <capsuleGeometry args={[0.25, 0.5, 4, 8]} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 1.6, 0]} material={headMaterial}>
          <sphereGeometry args={[0.2, 8, 8]} />
        </mesh>
        {/* Left arm */}
        <mesh position={[-0.35, 1, 0]} material={bodyMaterial}>
          <capsuleGeometry args={[0.08, 0.4, 4, 6]} />
        </mesh>
        {/* Right arm */}
        <mesh position={[0.35, 1, 0]} material={bodyMaterial}>
          <capsuleGeometry args={[0.08, 0.4, 4, 6]} />
        </mesh>
        {/* Left leg */}
        <mesh position={[-0.12, 0.35, 0]} material={legMaterial}>
          <capsuleGeometry args={[0.1, 0.4, 4, 6]} />
        </mesh>
        {/* Right leg */}
        <mesh position={[0.12, 0.35, 0]} material={legMaterial}>
          <capsuleGeometry args={[0.1, 0.4, 4, 6]} />
        </mesh>
      </group>
    </group>
  );
}

// Memo to prevent re-renders when parent updates
export const Avatar = memo(AvatarComponent);
