// src/components/nodes/_BaseNode.jsx
import { Handle, Position } from "@xyflow/react";
import { useCanvasStore } from "../../store/canvasStore.js";

export function NodeShell({ id, kind, title, icon, iconColor = "#6366f1", selected, children, handles = [], titleColor }) {
  const removeNode = useCanvasStore((s) => s.removeNode);

  return (
    <div className={`wb-node ${kind} ${selected ? "selected" : ""}`}>
      <button
        className="wb-close"
        title="Delete node"
        onClick={(e) => {
          e.stopPropagation();
          if (id) removeNode(id);
        }}
      >
        ×
      </button>
      <div className="header" style={titleColor ? { color: titleColor } : undefined}>
        {icon && <span className="icon" style={{ background: iconColor }}>{icon}</span>}
        <span>{title}</span>
      </div>
      <div className="body">{children}</div>
      {handles.map((h, i) => (
        <div key={i} className={`wb-handle-wrap ${h.position === Position.Left ? "left" : "right"}`} style={h.style}>
          <Handle type={h.type} position={h.position} id={h.id} />
          {h.label && <span className="wb-handle-label">{h.label}</span>}
        </div>
      ))}
    </div>
  );
}

export { Handle, Position };
