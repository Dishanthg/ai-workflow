// src/components/nodes/DiscordNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function DiscordNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="discord" title="Discord" icon="D" iconColor="#6366f1" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.webhook_url ? "Webhook set" : "Configure"}
      {selected && <NodeFields node={{ id, type: "discord", data }} />}
    </NodeShell>
  );
}
