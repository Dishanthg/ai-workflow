import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from bson import ObjectId
from datetime import datetime
from typing import List, Optional, Dict, Any
from database import get_db, ensure_db
from utils import decode_token
from engine import execute_pipeline

router = APIRouter()
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")


# ── Request schemas ──────────────────────────────────────────────────────────

class Node(BaseModel):
    id: str
    type: str
    position: dict = None
    data: dict = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "node_1",
                "type": "text",
                "position": {"x": 0, "y": 0},
                "data": {"label": "Hello"}
            }
        }

class Edge(BaseModel):
    source: str
    target: str
    id: Optional[str] = None

class CreatePipelineBody(BaseModel):
    name: str
    nodes: List[Node] = []
    edges: List[Edge] = []

class UpdatePipelineBody(BaseModel):
    name: Optional[str] = None
    nodes: Optional[List[Node]] = None
    edges: Optional[List[Edge]] = None

class RunPipelineBody(BaseModel):
    inputs: Optional[Dict[str, Any]] = None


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


# ── Routes ───────────────────────────────────────────────────────────────────

@router.post("/pipelines")
async def create_pipeline(body: CreatePipelineBody, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    doc = {
        "user_id": user_id,
        "name": body.name,
        "nodes": [node.model_dump() for node in body.nodes],
        "edges": [edge.model_dump() for edge in body.edges],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.pipelines.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    
    return {"id": str(result.inserted_id), "name": body.name, "nodes": doc["nodes"], "edges": doc["edges"]}


@router.get("/pipelines")
async def list_pipelines(user_id: str = Depends(get_current_user)):
    db = get_db()
    
    pipelines = []
    async for pipeline in db.pipelines.find({"user_id": user_id}):
        pipeline["_id"] = str(pipeline["_id"])
        pipeline["id"] = pipeline["_id"]
        pipelines.append(pipeline)
    
    return pipelines


@router.get("/pipelines/{pipeline_id}")
async def get_pipeline(pipeline_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    pipeline["_id"] = str(pipeline["_id"])
    pipeline["id"] = pipeline["_id"]
    
    return pipeline


@router.put("/pipelines/{pipeline_id}")
async def update_pipeline(pipeline_id: str, body: UpdatePipelineBody, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    update_data = {}
    if body.name is not None:
        update_data["name"] = body.name
    if body.nodes is not None:
        update_data["nodes"] = [node.model_dump() for node in body.nodes]
    if body.edges is not None:
        update_data["edges"] = [edge.model_dump() for edge in body.edges]
    
    update_data["updated_at"] = datetime.utcnow()
    
    await db.pipelines.update_one({"_id": obj_id}, {"$set": update_data})
    
    pipeline = await db.pipelines.find_one({"_id": obj_id})
    pipeline["_id"] = str(pipeline["_id"])
    pipeline["id"] = pipeline["_id"]
    
    return pipeline


@router.delete("/pipelines/{pipeline_id}")
async def delete_pipeline(pipeline_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    await db.pipelines.delete_one({"_id": obj_id})
    
    return {"message": "Pipeline deleted"}


@router.post("/pipelines/{pipeline_id}/run")
async def run_pipeline(pipeline_id: str, body: RunPipelineBody, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    nodes = pipeline.get("nodes", [])
    edges = pipeline.get("edges", [])
    
    try:
        result = await execute_pipeline(nodes, edges, inputs=body.inputs)
    except Exception as e:
        raise HTTPException(400, f"Pipeline execution failed: {str(e)}")
    
    return result
