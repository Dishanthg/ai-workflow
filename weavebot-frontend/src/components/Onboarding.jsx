// src/components/Onboarding.jsx — 5-step product tour with gold border
import { useState } from "react";

const STEPS = [
  {
    title: "Welcome to Weavebot",
    sub: "Build GenAI pipelines by dragging nodes onto the canvas and wiring them together — no code required.",
    preview: (
      <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.7 }}>
        <p style={{ margin: 0 }}>• Pick nodes from the palette up top</p>
        <p style={{ margin: 0 }}>• Connect handles to pass data</p>
        <p style={{ margin: 0 }}>• Hit <b>Run 🚀</b> to execute your pipeline</p>
      </div>
    ),
  },
  {
    title: "Custom Variables",
    sub: "Reference any node's output inside a text field using {{variable}} syntax. Weavebot resolves it at runtime.",
    preview: (
      <div style={{ fontSize: 12, fontFamily: "ui-monospace, monospace", lineHeight: 1.8 }}>
        <div style={{ border: "2px solid #5B6BF8", borderRadius: 8, padding: 8, marginBottom: 6 }}>Input · <b>Query</b> → "best pizza in town"</div>
        <div style={{ border: "2px solid #E0A100", borderRadius: 8, padding: 8 }}>
          Gemini · system: "You are a helpful assistant."<br />
          prompt: "User query: <b>{"{{query}}"}</b>"
        </div>
      </div>
    ),
  },
  {
    title: "Deploy Your Pipelines",
    sub: "Test your pipeline with live inputs, see the output, and turn it into an always-on automation.",
    preview: (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 11 }}>
        <div style={{ background: "#fff", border: "1px solid #e6e8ef", borderRadius: 8, padding: 8 }}><b>Inputs</b><br />Query: [textarea]</div>
        <div style={{ background: "#fff", border: "1px solid #e6e8ef", borderRadius: 8, padding: 8 }}><b>Output</b><br />"successfully sent email…"</div>
        <div style={{ background: "#fff", border: "1px solid #e6e8ef", borderRadius: 8, padding: 8 }}><b>Automation</b><br />Automate this ✨</div>
      </div>
    ),
  },
  {
    title: "Automations",
    sub: "Run pipelines on a schedule or via webhook. Your saved automations appear in a tidy list.",
    preview: (
      <div style={{ fontSize: 12, lineHeight: 2 }}>
        <div>1 · Resume generator <span style={{ color: "#94a3b8" }}>· 668f1c…</span></div>
        <div>2 · Financial report analysis <span style={{ color: "#94a3b8" }}>· 3a9b22…</span></div>
        <div>3 · send any discord message <span style={{ color: "#94a3b8" }}>· c41d07…</span></div>
        <div>4 · Summary of 5 emails <span style={{ color: "#94a3b8" }}>· 9fe210…</span></div>
      </div>
    ),
  },
  {
    title: "Templates & Knowledge",
    sub: "Fork 20+ prebuilt templates from the marketplace, and ground your LLMs with a RAG knowledge base.",
    preview: (
      <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.7 }}>
        <p style={{ margin: 0 }}>• Browse the Templates marketplace</p>
        <p style={{ margin: 0 }}>• Upload PDFs / docs to a Knowledge Base</p>
        <p style={{ margin: 0 }}>• Connect a Knowledge node for RAG</p>
      </div>
    ),
  },
];

export default function Onboarding({ onClose }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  return (
    <div className="wb-tour-backdrop" onClick={onClose}>
      <div className="wb-tour" onClick={(e) => e.stopPropagation()}>
        <button className="wb-close" onClick={onClose}>×</button>
        <h2>{step.title}</h2>
        <div className="sub">{step.sub}</div>
        <div className="preview">{step.preview}</div>
        <div className="footer">
          <div className="counter">{i + 1}/{STEPS.length}</div>
          <div className="nav">
            {i > 0 && <button className="prev" onClick={() => setI(i - 1)}>Previous</button>}
            {last
              ? <button className="next" onClick={onClose}>Get started</button>
              : <button className="next" onClick={() => setI(i + 1)}>Next</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
