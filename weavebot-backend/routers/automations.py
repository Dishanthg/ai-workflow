import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from bson import ObjectId
from datetime import datetime
from typing import Optional, List
from database import get_db, ensure_db
from utils import decode_token
from engine import execute_pipeline
import uuid

router = APIRouter()
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")


# ── Request schemas ──────────────────────────────────────────────────────────

class CreateAutomationBody(BaseModel):
    name: str
    pipeline_id: str
    trigger_type: str = "webhook"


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

@router.get("/automations")
async def list_automations(user_id: str = Depends(get_current_user)):
    db = get_db()
    
    automations = []
    async for automation in db.automations.find({"user_id": user_id}):
        automation["_id"] = str(automation["_id"])
        automation["id"] = automation["_id"]
        automations.append(automation)
    
    return automations


@router.post("/automations")
async def create_automation(body: CreateAutomationBody, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    # Verify pipeline exists and belongs to user
    try:
        pipeline_obj_id = ObjectId(body.pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": pipeline_obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    # Generate unique webhook URL
    webhook_id = str(uuid.uuid4())
    endpoint_url = f"http://localhost:8000/webhooks/automation/{webhook_id}"
    
    doc = {
        "user_id": user_id,
        "name": body.name,
        "pipeline_id": body.pipeline_id,
        "pipeline_name": pipeline.get("name", "Untitled Pipeline"),
        "trigger_type": body.trigger_type,
        "webhook_id": webhook_id,
        "endpoint_url": endpoint_url,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.automations.insert_one(doc)
    
    return {
        "id": str(result.inserted_id),
        "name": body.name,
        "pipeline_id": body.pipeline_id,
        "pipeline_name": pipeline.get("name", "Untitled Pipeline"),
        "trigger_type": body.trigger_type,
        "endpoint_url": endpoint_url
    }


@router.get("/automations/{automation_id}")
async def get_automation(automation_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(automation_id)
    except:
        raise HTTPException(400, "Invalid automation ID")
    
    automation = await db.automations.find_one({"_id": obj_id, "user_id": user_id})
    if automation is None:
        raise HTTPException(404, "Automation not found")
    
    automation["_id"] = str(automation["_id"])
    automation["id"] = automation["_id"]
    
    return automation


@router.get("/automations/{automation_id}/run")
async def run_automation(automation_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(automation_id)
    except:
        raise HTTPException(400, "Invalid automation ID")
    
    automation = await db.automations.find_one({"_id": obj_id, "user_id": user_id})
    if automation is None:
        raise HTTPException(404, "Automation not found")
    
    pipeline_id = automation.get("pipeline_id")
    
    # Verify pipeline exists
    try:
        pipeline_obj_id = ObjectId(pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": pipeline_obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    try:
        execution = await execute_pipeline(
            pipeline.get("nodes", []), pipeline.get("edges", [])
        )
    except Exception as e:
        raise HTTPException(400, f"Automation execution failed: {str(e)}")
    
    return {
        "status": "success",
        "automation_id": str(obj_id),
        "pipeline_name": pipeline.get("name", "Untitled Pipeline"),
        "output": execution.get("output"),
        "node_outputs": execution.get("node_outputs"),
    }


@router.delete("/automations/{automation_id}")
async def delete_automation(automation_id: str, user_id: str = Depends(get_current_user)):
    db = get_db()
    
    try:
        obj_id = ObjectId(automation_id)
    except:
        raise HTTPException(400, "Invalid automation ID")
    
    automation = await db.automations.find_one({"_id": obj_id, "user_id": user_id})
    if automation is None:
        raise HTTPException(404, "Automation not found")
    
    await db.automations.delete_one({"_id": obj_id})
    
    return {"message": "Automation deleted"}


# ── Webhook endpoint ─────────────────────────────────────────────────────────

@router.post("/webhooks/automation/{webhook_id}")
async def webhook_trigger(webhook_id: str):
    """
    Public webhook endpoint for triggering automations
    """
    db = await ensure_db()
    if db is None:
        raise HTTPException(503, "Database unavailable")
    
    automation = await db.automations.find_one({"webhook_id": webhook_id})
    if automation is None:
        raise HTTPException(404, "Automation not found")
    
    pipeline_id = automation.get("pipeline_id")
    user_id = automation.get("user_id")
    
    # Verify pipeline exists
    try:
        pipeline_obj_id = ObjectId(pipeline_id)
    except:
        raise HTTPException(400, "Invalid pipeline ID")
    
    pipeline = await db.pipelines.find_one({"_id": pipeline_obj_id, "user_id": user_id})
    if pipeline is None:
        raise HTTPException(404, "Pipeline not found")
    
    try:
        execution = await execute_pipeline(
            pipeline.get("nodes", []), pipeline.get("edges", [])
        )
    except Exception as e:
        raise HTTPException(400, f"Webhook execution failed: {str(e)}")
    
    return {
        "status": "success",
        "automation_id": str(automation["_id"]),
        "pipeline_id": str(pipeline_obj_id),
        "output": execution.get("output"),
    }
