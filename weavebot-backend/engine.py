# engine.py — Weavebot pipeline execution engine
#
# Builds a Directed Acyclic Graph (DAG) from nodes + edges, topologically
# sorts it (Kahn's algorithm), then executes each node in order. Every node
# writes its result into `res_map` keyed by node id, and any text field may
# reference another node's output via {{variable}} interpolation.
#
#   {{name}}  -> output of the node whose `fieldName` (or id) is `name`
#
# Supported node kinds:
#   input, output, text, file, llm, api, discord, knowledge
#   gmail, gdocs, gsheets, gforms, notion, airtable  (require credentials;
#   they return a clear error instead of silently failing the pipeline)

import os
import re
import json
import math
import time
from typing import Any, Dict, List, Optional

import httpx

from database import ensure_db

VAR_PATTERN = re.compile(r"\{\{\s*([\w.\-]+)\s*\}\}")


# ── DAG helpers ──────────────────────────────────────────────────────────────

def build_graph(nodes: List[dict], edges: List[dict]):
    """Return (adjacency, in_degree, incoming) for Kahn's algorithm.

    adjacency : source_id -> [target_id, ...]
    in_degree : node_id   -> number of incoming edges
    incoming  : target_id -> { target_handle: [source_id, ...] }
    """
    ids = {n.get("id") for n in nodes}
    adjacency: Dict[str, List[str]] = {nid: [] for nid in ids}
    in_degree: Dict[str, int] = {nid: 0 for nid in ids}
    incoming: Dict[str, Dict[str, List[str]]] = {nid: {} for nid in ids}

    def add_edge(src, tgt, handle="input"):
        if src not in ids or tgt not in ids or src == tgt:
            return
        if tgt not in adjacency[src]:
            adjacency[src].append(tgt)
            in_degree[tgt] += 1
        incoming.setdefault(tgt, {}).setdefault(handle, [])
        if src not in incoming[tgt][handle]:
            incoming[tgt][handle].append(src)

    for e in edges:
        add_edge(e.get("source"), e.get("target"), e.get("targetHandle") or "input")

    return adjacency, in_degree, incoming


def add_variable_dependencies(nodes: List[dict], edges: List[dict], field_map: Dict[str, str]):
    """Add implicit edges so a node that references {{var}} runs after the
    node that provides that variable (matched by fieldName, else by id)."""
    for n in nodes:
        nid = n.get("id")
        blob = json.dumps(n.get("data") or {}, ensure_ascii=False)
        for var in set(VAR_PATTERN.findall(blob)):
            provider = field_map.get(var) or (var if var in field_map else None)
            if provider and provider != nid:
                edges.append({"source": provider, "target": nid, "targetHandle": "input"})
    return edges


def topo_sort(adjacency: Dict[str, List[str]], in_degree: Dict[str, int]) -> Optional[List[str]]:
    """Kahn's algorithm. Returns ordered node ids, or None if a cycle exists."""
    from collections import deque

    deg = dict(in_degree)
    queue = deque([nid for nid, d in deg.items() if d == 0])
    order: List[str] = []

    while queue:
        node = queue.popleft()
        order.append(node)
        for nxt in adjacency.get(node, []):
            deg[nxt] -= 1
            if deg[nxt] == 0:
                queue.append(nxt)

    if len(order) != len(adjacency):
        return None
    return order


# ── Variable interpolation ────────────────────────────────────────────────────

def _to_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, (dict, list)):
        try:
            return json.dumps(value, ensure_ascii=False)
        except TypeError:
            return str(value)
    return str(value)


def interpolate(template: Any, res_map: Dict[str, Any], field_map: Dict[str, str]) -> Any:
    """Replace {{var}} occurrences in str/list/dict with resolved values.

    Resolution order for `var`:
      1. a node whose fieldName == var  (res_map[node_id])
      2. a node id == var               (res_map[var])
      3. otherwise the literal is left untouched
    """
    if isinstance(template, str):
        def repl(m):
            name = m.group(1)
            node_id = field_map.get(name) or name
            if node_id in res_map:
                return _to_text(res_map[node_id])
            return m.group(0)

        return VAR_PATTERN.sub(repl, template)

    if isinstance(template, list):
        return [interpolate(v, res_map, field_map) for v in template]

    if isinstance(template, dict):
        return {k: interpolate(v, res_map, field_map) for k, v in template.items()}

    return template


def build_field_map(nodes: List[dict]) -> Dict[str, str]:
    """Map a node's fieldName (or id) -> node id, for {{var}} lookup."""
    fmap: Dict[str, str] = {}
    for n in nodes:
        nid = n.get("id")
        data = n.get("data") or {}
        field = data.get("fieldName")
        if field:
            fmap[field] = nid
        fmap[nid] = nid
    return fmap


# ── LLM provider calls ────────────────────────────────────────────────────────

async def call_llm(provider: str, config: dict) -> str:
    """Call an LLM provider and return the generated text.

    Reads API keys / bases from environment variables. Raises a clear error
    if the provider is not configured.
    """
    provider = (provider or "openai").lower()
    model = config.get("model") or "gpt-4o-mini"
    system = config.get("system") or ""
    prompt = config.get("prompt") or ""
    temperature = float(config.get("temperature", 0.7))
    max_tokens = int(config.get("max_tokens", 1000))

    headers = {"Content-Type": "application/json"}

    if provider in ("openai", "perplexity", "llama"):
        if provider == "openai":
            key = os.getenv("OPENAI_API_KEY")
            url = "https://api.openai.com/v1/chat/completions"
        elif provider == "perplexity":
            key = os.getenv("PERPLEXITY_API_KEY")
            url = "https://api.perplexity.ai/chat/completions"
        else:  # llama via OpenAI-compatible base (e.g. Together)
            key = os.getenv("LLAMA_API_KEY")
            url = os.getenv("LLAMA_API_BASE", "https://api.together.xyz/v1/chat/completions")

        if not key:
            raise RuntimeError(f"{provider} is not configured (missing API key)")

        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        headers["Authorization"] = f"Bearer {key}"

    elif provider == "anthropic":
        key = os.getenv("ANTHROPIC_API_KEY")
        if not key:
            raise RuntimeError("anthropic is not configured (missing ANTHROPIC_API_KEY)")
        url = "https://api.anthropic.com/v1/messages"
        payload = {
            "model": model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "system": system,
            "messages": [{"role": "user", "content": prompt}],
        }
        headers["x-api-key"] = key
        headers["anthropic-version"] = "2023-06-01"

    elif provider == "gemini":
        key = os.getenv("GEMINI_API_KEY")
        if not key:
            raise RuntimeError("gemini is not configured (missing GEMINI_API_KEY)")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
        parts = []
        if system:
            parts.append({"text": f"[System]\n{system}"})
        parts.append({"text": prompt})
        payload = {"contents": [{"role": "user", "parts": parts}]}

    else:
        raise RuntimeError(f"Unsupported LLM provider: {provider}")

    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code >= 400:
            raise RuntimeError(f"{provider} API error {resp.status_code}: {resp.text[:300]}")

        data = resp.json()

    # Normalize the response into a plain string.
    try:
        if provider == "anthropic":
            return "".join(b.get("text", "") for b in data.get("content", []))
        if provider == "gemini":
            return "".join(
                p.get("text", "")
                for c in data.get("candidates", [])
                for p in c.get("content", {}).get("parts", [])
            )
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        return json.dumps(data, ensure_ascii=False)


# ── Integration helpers ───────────────────────────────────────────────────────

async def call_api_node(config: dict) -> Any:
    method = (config.get("method") or "GET").upper()
    url = config.get("url") or ""
    if not url:
        raise RuntimeError("API node has no URL")

    raw_headers = config.get("headers") or {}
    headers = {}
    if isinstance(raw_headers, str):
        try:
            raw_headers = json.loads(raw_headers) or {}
        except json.JSONDecodeError:
            raw_headers = {}
    for k, v in (raw_headers or {}).items():
        headers[str(k)] = str(v)

    body = None
    if method in ("POST", "PUT", "PATCH"):
        raw_body = config.get("body")
        if isinstance(raw_body, str):
            try:
                body = json.loads(raw_body)
            except json.JSONDecodeError:
                body = raw_body
        else:
            body = raw_body

    async with httpx.AsyncClient(timeout=60, follow_redirects=True) as client:
        resp = await client.request(method, url, headers=headers, json=body if isinstance(body, (dict, list)) else None,
                                    content=body if isinstance(body, str) else None)
        try:
            return resp.json()
        except ValueError:
            return resp.text


async def call_discord(config: dict) -> Any:
    webhook = config.get("webhook_url") or ""
    if not webhook:
        raise RuntimeError("Discord node has no webhook URL")
    content = config.get("message") or ""
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(webhook, json={"content": content})
        if resp.status_code >= 400:
            raise RuntimeError(f"Discord webhook error {resp.status_code}: {resp.text[:200]}")
        try:
            return resp.json()
        except ValueError:
            return {"status": resp.status_code}


async def call_knowledge(db, config: dict, query_text: str, top_k: int = 5) -> str:
    """Retrieve the top-k chunks from the selected knowledge base."""
    kb_id = config.get("database_id")
    if not kb_id:
        raise RuntimeError("Knowledge node has no database selected")
    from bson import ObjectId
    try:
        obj_id = ObjectId(kb_id)
    except Exception:
        raise RuntimeError("Invalid knowledge base id")

    kb = await db.knowledge_bases.find_one({"_id": obj_id})
    if kb is None:
        raise RuntimeError("Knowledge base not found")

    chunks = kb.get("chunks") or []
    if not chunks:
        return "(knowledge base has no indexed content)"

    scored = []
    q_tokens = set(re.findall(r"\w+", (query_text or "").lower()))
    for ch in chunks:
        text = ch.get("text", "")
        c_tokens = re.findall(r"\w+", text.lower())
        if not q_tokens:
            scored.append((0.0, ch))
            continue
        score = sum(1 for t in c_tokens if t in q_tokens) / max(1, len(c_tokens))
        scored.append((score, ch))

    scored.sort(key=lambda x: x[0], reverse=True)
    top = [c for _, c in scored[: max(1, top_k)] if _ > 0]
    if not top:
        return "(no relevant chunks found)"

    return "\n\n".join(c.get("text", "") for c in top)


# ── Per-node execution ────────────────────────────────────────────────────────

async def execute_node(node: dict, res_map: Dict[str, Any], incoming: Dict[str, str],
                       field_map: Dict[str, str], db, inputs: Dict[str, Any]) -> Any:
    ntype = node.get("type")
    data = node.get("data") or {}
    node_id = node.get("id")

    def inval(handle: str, default: Any = None) -> Any:
        srcs = incoming.get(handle, [])
        for src in srcs:
            if src in res_map:
                return res_map[src]
        return default

    def invals(handle: str) -> List[Any]:
        return [res_map[s] for s in incoming.get(handle, []) if s in res_map]

    # Resolve any edge-driven text input first.
    if ntype == "input":
        field = data.get("fieldName")
        if field and field in (inputs or {}):
            return inputs[field]
        if node_id in (inputs or {}):
            return inputs[node_id]
        return data.get("value", "")

    if ntype == "output":
        vals = invals("input")
        if vals:
            return "\n".join(_to_text(v) for v in vals)
        return data.get("label", "") or ""

    if ntype == "text":
        return interpolate(data.get("value", ""), res_map, field_map)

    if ntype == "file":
        return data.get("fileName") or data.get("value") or ""

    if ntype == "llm":
        system = interpolate(inval("system", data.get("system", "")), res_map, field_map)
        prompt = interpolate(inval("prompt", data.get("prompt", "")), res_map, field_map)
        config = {
            "model": data.get("model"),
            "system": system,
            "prompt": prompt,
            "temperature": data.get("temperature", 0.7),
            "max_tokens": data.get("max_tokens", 1000),
        }
        return await call_llm(data.get("provider", "openai"), config)

    if ntype == "api":
        config = {
            "method": interpolate(data.get("method", "GET"), res_map, field_map),
            "url": interpolate(data.get("url", ""), res_map, field_map),
            "headers": interpolate(data.get("headers", ""), res_map, field_map),
            "body": interpolate(data.get("body", ""), res_map, field_map),
        }
        return await call_api_node(config)

    if ntype == "discord":
        config = {
            "webhook_url": interpolate(data.get("webhook_url", ""), res_map, field_map),
            "message": interpolate(inval("input", data.get("message", "")), res_map, field_map),
        }
        return await call_discord(config)

    if ntype == "knowledge":
        query = interpolate(inval("query", data.get("query", "")), res_map, field_map)
        top_k = int(data.get("top_k", 5) or 5)
        return await call_knowledge(db, data, query, top_k)

    # Google / Notion / Airtable integrations require credentials/OAuth that
    # are not wired up in this build. Fail loudly but descriptively.
    if ntype in ("gmail", "gdocs", "gsheets", "gforms", "notion", "airtable"):
        raise RuntimeError(
            f"The '{ntype}' node requires connected credentials which are not "
            f"configured in this build. Connect the integration to enable it."
        )

    # Unknown node type — pass through whatever edge input it received.
    return inval("input", "")


# ── Public entry point ─────────────────────────────────────────────────────────

async def execute_pipeline(nodes: List[dict], edges: List[dict],
                           inputs: Optional[Dict[str, Any]] = None) -> dict:
    """Execute a pipeline and return a structured result."""
    db = await ensure_db()
    if db is None:
        raise RuntimeError("Database unavailable")

    field_map = build_field_map(nodes)
    # Implicit edges so variable references respect execution order.
    edges = add_variable_dependencies(nodes, list(edges), field_map)

    adjacency, in_degree, incoming_all = build_graph(nodes, edges)
    order = topo_sort(adjacency, in_degree)
    if order is None:
        raise RuntimeError("Pipeline contains a cycle — cannot execute")

    by_id = {n.get("id"): n for n in nodes}
    res_map: Dict[str, Any] = {}

    for node_id in order:
        node = by_id[node_id]
        incoming = incoming_all.get(node_id, {})
        try:
            result = await execute_node(node, res_map, incoming, field_map, db, inputs or {})
        except Exception as exc:  # surface a per-node error without aborting context
            result = {"__error__": str(exc)}
        res_map[node_id] = result

    # Determine the final output: the 'output' node(s), else the last node.
    output_nodes = [n for n in nodes if n.get("type") == "output"]
    if output_nodes:
        final = {n.get("id"): res_map.get(n.get("id")) for n in output_nodes}
        output_value = next(iter(final.values()), None)
    else:
        last = order[-1] if order else None
        final = {last: res_map.get(last)} if last else {}
        output_value = res_map.get(last)

    return {
        "status": "success",
        "output": output_value,
        "outputs": final,
        "node_outputs": res_map,
        "executed_at": int(time.time()),
    }
