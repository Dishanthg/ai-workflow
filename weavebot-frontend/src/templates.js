// src/templates.js — prebuilt pipeline templates for the marketplace
function build(name, chain, opts = {}) {
  const nodes = chain.map((c, idx) => ({
    id: `t${idx + 1}`,
    type: c.type,
    position: { x: 40 + idx * 260, y: 80 },
    data: { label: c.label || c.type, ...(c.data || {}) },
  }));
  const edges = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const inHandle = chain[i + 1].inHandle || "input";
    edges.push({ source: nodes[i].id, target: nodes[i + 1].id, targetHandle: inHandle });
  }
  return { name, ...opts, nodes, edges };
}

export const TEMPLATES = [
  build("Daily Summary Email", [
    { type: "input", label: "Input", data: { fieldName: "topic", value: "today" } },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Summarize news.", prompt: "Summarize the top news for {{topic}}." }, inHandle: "prompt" },
    { type: "gmail", label: "Gmail", data: { action: "Send Email", to: "", subject: "Daily Summary", body: "{{response}}" } },
  ], { category: "Gmail", icon: "M", color: "#ea4335" }),

  build("Discord Announcer", [
    { type: "input", label: "Input", data: { fieldName: "msg", value: "Hello!" } },
    { type: "discord", label: "Discord", data: { webhook_url: "", message: "{{msg}}" } },
  ], { category: "Discord", icon: "D", color: "#5865f2" }),

  build("AI Chat Assistant", [
    { type: "input", label: "Input", data: { fieldName: "question", value: "" } },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "You are a helpful assistant.", prompt: "{{question}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Assistant", icon: "✦", color: "#10a37f" }),

  build("RAG Chatbot", [
    { type: "input", label: "Input", data: { fieldName: "query", value: "" } },
    { type: "knowledge", label: "Knowledge", data: { database_id: "", query: "{{query}}", top_k: 5 }, inHandle: "query" },
    { type: "llm", label: "Anthropic", data: { provider: "anthropic", model: "claude-3-5-sonnet", system: "Use the context to answer.", prompt: "Context: {{response}}\n\nQuestion: {{query}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Email Drafter", [
    { type: "input", label: "Input", data: { fieldName: "points", value: "" } },
    { type: "llm", label: "Gemini", data: { provider: "gemini", model: "gemini-1.5-flash", system: "Write professional emails.", prompt: "Draft an email about: {{points}}" }, inHandle: "prompt" },
    { type: "gmail", label: "Gmail", data: { action: "Send Email", to: "", subject: "Draft", body: "{{response}}" } },
  ], { category: "Gmail", icon: "M", color: "#ea4335" }),

  build("Discord Mod Bot", [
    { type: "input", label: "Input", data: { fieldName: "report", value: "" } },
    { type: "llm", label: "Perplexity", data: { provider: "perplexity", model: "sonar-small", system: "You are a moderator.", prompt: "Moderate: {{report}}" }, inHandle: "prompt" },
    { type: "discord", label: "Discord", data: { webhook_url: "", message: "{{response}}" } },
  ], { category: "Discord", icon: "D", color: "#5865f2" }),

  build("PDF Q&A", [
    { type: "input", label: "Input", data: { fieldName: "q", value: "" } },
    { type: "knowledge", label: "Knowledge", data: { database_id: "", query: "{{q}}", top_k: 5 }, inHandle: "query" },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Answer from context only.", prompt: "{{response}}\n\n{{q}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Airtable → Sheets", [
    { type: "airtable", label: "Airtable", data: { base_id: "", table_name: "", action: "Read" } },
    { type: "llm", label: "Llama", data: { provider: "llama", model: "llama-3.1-70b", system: "Format data.", prompt: "Format: {{response}}" }, inHandle: "prompt" },
    { type: "gsheets", label: "GSheets", data: { spreadsheet_id: "", range: "A1", action: "Write" } },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Notion Note Taker", [
    { type: "input", label: "Input", data: { fieldName: "note", value: "" } },
    { type: "notion", label: "Notion", data: { action: "Create Page", page_id: "", content: "{{note}}" } },
  ], { category: "Assistant", icon: "N", color: "#1f2937" }),

  build("Meeting Summarizer", [
    { type: "input", label: "Input", data: { fieldName: "transcript", value: "" } },
    { type: "llm", label: "Anthropic", data: { provider: "anthropic", model: "claude-3-5-sonnet", system: "Summarize meetings.", prompt: "Summarize: {{transcript}}" }, inHandle: "prompt" },
    { type: "gmail", label: "Gmail", data: { action: "Send Email", to: "", subject: "Meeting Notes", body: "{{response}}" } },
  ], { category: "Gmail", icon: "M", color: "#ea4335" }),

  build("Tweet Generator", [
    { type: "input", label: "Input", data: { fieldName: "topic", value: "" } },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Write tweets.", prompt: "Tweet about {{topic}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Assistant", icon: "✦", color: "#10a37f" }),

  build("Discord News Feed", [
    { type: "llm", label: "Gemini", data: { provider: "gemini", model: "gemini-1.5-flash", system: "Write a news digest.", prompt: "News digest for today." }, inHandle: "prompt" },
    { type: "discord", label: "Discord", data: { webhook_url: "", message: "{{response}}" } },
  ], { category: "Discord", icon: "D", color: "#5865f2" }),

  build("Customer Support Reply", [
    { type: "input", label: "Input", data: { fieldName: "ticket", value: "" } },
    { type: "knowledge", label: "Knowledge", data: { database_id: "", query: "{{ticket}}", top_k: 5 }, inHandle: "query" },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Support agent. Use context.", prompt: "{{response}}\n\nTicket: {{ticket}}" }, inHandle: "prompt" },
    { type: "gmail", label: "Gmail", data: { action: "Send Email", to: "", subject: "Re: your request", body: "{{response}}" } },
  ], { category: "Gmail", icon: "M", color: "#ea4335" }),

  build("Blog Outline", [
    { type: "input", label: "Input", data: { fieldName: "subject", value: "" } },
    { type: "llm", label: "Llama", data: { provider: "llama", model: "llama-3.1-70b", system: "Outline blogs.", prompt: "Outline a blog on {{subject}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Resume Generator", [
    { type: "input", label: "Input", data: { fieldName: "experience", value: "" } },
    { type: "llm", label: "Anthropic", data: { provider: "anthropic", model: "claude-3-5-sonnet", system: "Write resumes.", prompt: "Resume from: {{experience}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Assistant", icon: "✦", color: "#10a37f" }),

  build("Financial Analysis", [
    { type: "airtable", label: "Airtable", data: { base_id: "", table_name: "", action: "Read" } },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Financial analyst.", prompt: "Analyze: {{response}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Docs Writer", [
    { type: "input", label: "Input", data: { fieldName: "brief", value: "" } },
    { type: "llm", label: "Gemini", data: { provider: "gemini", model: "gemini-1.5-flash", system: "Write docs.", prompt: "{{brief}}" }, inHandle: "prompt" },
    { type: "gdocs", label: "GDocs", data: { document_id: "", action: "Write" } },
  ], { category: "Assistant", icon: "GD", color: "#2563eb" }),

  build("Forms Collector", [
    { type: "gforms", label: "GForms", data: { form_id: "", action: "Read" } },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Summarize responses.", prompt: "Summarize: {{response}}" }, inHandle: "prompt" },
    { type: "gsheets", label: "GSheets", data: { spreadsheet_id: "", range: "A1", action: "Write" } },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Translation Bot", [
    { type: "input", label: "Input", data: { fieldName: "text", value: "" } },
    { type: "llm", label: "Perplexity", data: { provider: "perplexity", model: "sonar-small", system: "Translate to French.", prompt: "Translate: {{text}}" }, inHandle: "prompt" },
    { type: "discord", label: "Discord", data: { webhook_url: "", message: "{{response}}" } },
  ], { category: "Discord", icon: "D", color: "#5865f2" }),

  build("Code Explainer", [
    { type: "input", label: "Input", data: { fieldName: "code", value: "" } },
    { type: "llm", label: "OpenAI", data: { provider: "openai", model: "gpt-4o-mini", system: "Explain code simply.", prompt: "Explain:\n{{code}}" }, inHandle: "prompt" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Assistant", icon: "✦", color: "#10a37f" }),

  build("Daily Joke to Discord", [
    { type: "llm", label: "Gemini", data: { provider: "gemini", model: "gemini-1.5-flash", system: "Tell a clean joke.", prompt: "Tell me a joke." }, inHandle: "prompt" },
    { type: "discord", label: "Discord", data: { webhook_url: "", message: "{{response}}" } },
  ], { category: "Discord", icon: "D", color: "#5865f2" }),

  build("Knowledge Indexer", [
    { type: "input", label: "Input", data: { fieldName: "doc", value: "" } },
    { type: "knowledge", label: "Knowledge", data: { database_id: "", query: "{{doc}}", top_k: 3 }, inHandle: "query" },
    { type: "output", label: "Output", data: {} },
  ], { category: "Gen AI", icon: "✨", color: "#8b5cf6" }),

  build("Lead Enricher", [
    { type: "airtable", label: "Airtable", data: { base_id: "", table_name: "", action: "Read" } },
    { type: "llm", label: "Anthropic", data: { provider: "anthropic", model: "claude-3-5-sonnet", system: "Enrich lead info.", prompt: "Enrich: {{response}}" }, inHandle: "prompt" },
    { type: "gmail", label: "Gmail", data: { action: "Send Email", to: "", subject: "Following up", body: "{{response}}" } },
  ], { category: "Gmail", icon: "M", color: "#ea4335" }),
];

export const TEMPLATE_CATEGORIES = ["All Templates", "Gmail", "Discord", "Assistant", "Gen AI", "Saved"];
