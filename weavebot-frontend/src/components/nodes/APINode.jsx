// src/components/nodes/APINode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function APINode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="api" title="API" icon="AP" iconColor="#0f766e" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {(data.method || "GET") + " " + (data.url || "")}
      {selected && <NodeFields node={{ id, type: "api", data }} />}
    </NodeShell>
  );
}
