// src/components/nodes/APINode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function APINode({ data, selected }) {
  return (
    <NodeShell kind="api" title="API" icon="AP" iconColor="#0f766e" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {(data.method || "GET") + " " + (data.url || "")}
    </NodeShell>
  );
}
