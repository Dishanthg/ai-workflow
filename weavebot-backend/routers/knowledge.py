import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
from database import get_db
from utils import decode_token

router = APIRouter()
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")

UPLOAD_DIR = "uploads/knowledge"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ── Request schemas ──────────────────────────────────────────────────────────

class KnowledgeBase(BaseModel):
    name: str
    documents: Optional[List[dict]] = []


# ── Helpers ──────────────────────────────────────────────────────────────────

async def get_current_user(token: str = Depends(oauth2)):
    db = get_db()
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
    """Extract text content from uploaded file"""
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
            # Placeholder - would need pypdf library for real PDF parsing
            return f"PDF file: {os.path.basename(filepath)}"
        
        return ""
    except Exception as e:
        print(f"Error reading file: {e}")
        return ""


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
    doc = {
        "user_id": user_id,
        "name": name,
        "documents": documents,
        "document_count": len(documents),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.knowledge_bases.insert_one(doc)
    
    return {
        "id": str(result.inserted_id),
        "name": name,
        "document_count": len(documents),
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
    db = get_db()
    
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
    await db.knowledge_bases.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "documents": updated_docs,
                "document_count": len(updated_docs),
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {
        "message": f"Added {len(new_documents)} document(s)",
        "document_count": len(updated_docs)
    }
