import sys
import os
import re
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
from database import get_db, ensure_db
from utils import decode_token

router = APIRouter()
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")

UPLOAD_DIR = "uploads/knowledge"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ── Request schemas ──────────────────────────────────────────────────────────

class KnowledgeBase(BaseModel):
    name: str
    documents: Optional[List[dict]] = []


class KnowledgeQueryBody(BaseModel):
    query: str
    top_k: Optional[int] = 5


# ── Helpers ──────────────────────────────────────────────────────────────────

async def get_current_user(token: str = Depends(oauth2)):
    db = await ensure_db()
    if db is None:
        raise HTTPException(503, "Database unavailable")
    try:
        payload = decode_token(token)
        user_id = payload["sub"]
    except Exception:
        raise HTTPException(401, "Invalid or expired token")
    
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if user is None:
        raise HTTPException(404, "User not found")
    
    return str(user["_id"])


def extract_file_content(filepath: str) -> str:
    """Extract plain text from an uploaded file."""
    try:
        ext = os.path.splitext(filepath)[1].lower()
        
        if ext == '.txt':
            with open(filepath, 'r', encoding='utf-8') as f:
                return f.read()
        
        elif ext == '.json':
            with open(filepath, 'r', encoding='utf-8') as f:
                return f.read()
        
        elif ext == '.csv':
            with open(filepath, 'r', encoding='utf-8') as f:
                return f.read()
        
        elif ext == '.pdf':
            try:
                from pypdf import PdfReader
            except ImportError:
                return f"[PDF parsing unavailable — install pypdf] {os.path.basename(filepath)}"
            try:
                reader = PdfReader(filepath)
                return "\n".join((p.extract_text() or "") for p in reader.pages)
            except Exception:
                return f"[Could not parse PDF] {os.path.basename(filepath)}"
        
        return ""
    except Exception as e:
        print(f"Error reading file: {e}")
        return ""


def chunk_text(text: str, size: int = 800, overlap: int = 100) -> List[str]:
    """Split text into overlapping chunks, breaking on sentence/paragraph edges."""
    text = (text or "").strip()
    if not text:
        return []
    if len(text) <= size:
        return [text]

    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        # Try to break on a sentence/line boundary near `end`.
        boundary = text.rfind("\n", start, end)
        if boundary <= start:
            boundary = text.rfind(". ", start, end)
        if boundary > start and end < len(text):
            end = boundary + 1
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = max(start + 1, end - overlap)
    return chunks


def build_chunks(documents: List[dict]) -> List[dict]:
    chunks = []
    for doc in documents:
        for i, piece in enumerate(chunk_text(doc.get("content", ""))):
            chunks.append({
                "text": piece,
                "source": doc.get("filename", "document"),
                "index": len(chunks),
            })
    return chunks


# ── Routes ───────────────────────────────────────────────────────────────────

@router.post("/knowledge")
async def create_knowledge_base(
    name: str = Form(...),
    files: List[UploadFile] = File(default=[]),
    user_id: str = Depends(get_current_user)
):
    db = get_db()
    
    documents = []
    
    # Process uploaded files
    for file in files:
        if not file.filename:
            continue
        
        # Save file
        file_path = os.path.join(UPLOAD_DIR, f"{user_id}_{file.filename}")
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Extract content
        file_content = extract_file_content(file_path)
        
        documents.append({
            "filename": file.filename,
            "content": file_content,
            "uploaded_at": datetime.utcnow()
        })
    
    # Create knowledge base document
    chunks = build_chunks(documents)
    doc = {
        "user_id": user_id,
        "name": name,
        "documents": documents,
        "document_count": len(documents),
        "chunks": chunks,
        "chunk_count": len(chunks),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.knowledge_bases.insert_one(doc)
    
    return {
        "id": str(result.inserted_id),
        "name": name,
        "document_count": len(documents),
        "chunk_count": len(chunks),
        "documents": documents
    }


@router.get("/knowledge")
async def list_knowledge_bases(user_id: str = Depends(get_current_user)):
    db = get_db()
    
    knowledge_bases = []
    async for kb in db.knowledge_bases.find({"user_id": user_id}):
        kb["_id"] = str(kb["_id"])
        kb["id"] = kb["_id"]
        kb["preview"] = kb.get("name", "")
        knowledge_bases.append(kb)
    
    return knowledge_bases


@router.get("/knowledge/{kb_id}")
async def get_knowledge_base(kb_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(kb_id)
    except:
        raise HTTPException(400, "Invalid knowledge base ID")
    
    kb = await db.knowledge_bases.find_one({"_id": obj_id, "user_id": user_id})
    if kb is None:
        raise HTTPException(404, "Knowledge base not found")
    
    kb["_id"] = str(kb["_id"])
    kb["id"] = kb["_id"]
    
    return kb


@router.delete("/knowledge/{kb_id}")
async def delete_knowledge_base(kb_id: str, user_id: str = Depends(get_current_user)):
    db = await ensure_db()
    if db is None:
        raise HTTPException(503, "Database unavailable")
    
    try:
        obj_id = ObjectId(kb_id)
    except:
        raise HTTPException(400, "Invalid knowledge base ID")
    
    kb = await db.knowledge_bases.find_one({"_id": obj_id, "user_id": user_id})
    if kb is None:
        raise HTTPException(404, "Knowledge base not found")
    
    # Clean up uploaded files
    for doc in kb.get("documents", []):
        file_path = os.path.join(UPLOAD_DIR, f"{user_id}_{doc.get('filename', '')}")
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except:
                pass
    
    await db.knowledge_bases.delete_one({"_id": obj_id})
    
    return {"message": "Knowledge base deleted"}


@router.post("/knowledge/{kb_id}/add-documents")
async def add_documents(
    kb_id: str,
    files: List[UploadFile] = File(...),
    user_id: str = Depends(get_current_user)
):
    db = get_db()
    
    try:
        obj_id = ObjectId(kb_id)
    except:
        raise HTTPException(400, "Invalid knowledge base ID")
    
    kb = await db.knowledge_bases.find_one({"_id": obj_id, "user_id": user_id})
    if kb is None:
        raise HTTPException(404, "Knowledge base not found")
    
    new_documents = []
    
    for file in files:
        if not file.filename:
            continue
        
        file_path = os.path.join(UPLOAD_DIR, f"{user_id}_{file.filename}")
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        file_content = extract_file_content(file_path)
        
        new_documents.append({
            "filename": file.filename,
            "content": file_content,
            "uploaded_at": datetime.utcnow()
        })
    
    # Add documents to existing knowledge base
    updated_docs = kb.get("documents", []) + new_documents
    updated_chunks = build_chunks(updated_docs)
    await db.knowledge_bases.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "documents": updated_docs,
                "document_count": len(updated_docs),
                "chunks": updated_chunks,
                "chunk_count": len(updated_chunks),
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {
        "message": f"Added {len(new_documents)} document(s)",
        "document_count": len(updated_docs),
        "chunk_count": len(updated_chunks)
    }


@router.post("/knowledge/{kb_id}/query")
async def query_knowledge_base(
    kb_id: str,
    body: KnowledgeQueryBody,
    user_id: str = Depends(get_current_user)
):
    """RAG query: return the top-k most relevant chunks for a query string."""
    db = get_db()
    
    try:
        obj_id = ObjectId(kb_id)
    except:
        raise HTTPException(400, "Invalid knowledge base ID")
    
    kb = await db.knowledge_bases.find_one({"_id": obj_id, "user_id": user_id})
    if kb is None:
        raise HTTPException(404, "Knowledge base not found")
    
    chunks = kb.get("chunks") or []
    if not chunks:
        return {"query": body.query, "results": [], "context": "(no indexed content)"}
    
    top_k = max(1, body.top_k or 5)
    q_tokens = set(re.findall(r"\w+", (body.query or "").lower()))
    
    scored = []
    for ch in chunks:
        text = ch.get("text", "")
        c_tokens = re.findall(r"\w+", text.lower())
        score = sum(1 for t in c_tokens if t in q_tokens) / max(1, len(c_tokens)) if q_tokens else 0.0
        scored.append((score, ch))
    
    scored.sort(key=lambda x: x[0], reverse=True)
    top = [c for s, c in scored[:top_k] if s > 0]
    
    context = "\n\n".join(c.get("text", "") for c in top)
    return {
        "query": body.query,
        "results": [{"text": c.get("text", ""), "source": c.get("source"), "score": round(s, 4)}
                    for s, c in scored[:top_k] if s > 0],
        "context": context or "(no relevant chunks found)",
    }
