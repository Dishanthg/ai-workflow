import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from bson import ObjectId
from datetime import datetime
from database import get_db, ensure_db
from utils import hash_password, verify_password, create_access_token, create_refresh_token, decode_token

router = APIRouter()
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")


async def require_db():
    db = await ensure_db()
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable")
    return db


# ── Request schemas ──────────────────────────────────────────────────────────

class RegisterBody(BaseModel):
    email: str
    password: str
    name: str = ""

class LoginBody(BaseModel):
    email: str
    password: str

class RefreshBody(BaseModel):
    refreshToken: str


# ── Helpers ──────────────────────────────────────────────────────────────────

def make_tokens(user_id: str, email: str):
    data = {"sub": user_id, "email": email}
    return create_access_token(data), create_refresh_token(data)

async def save_refresh(db, user_id: str, token: str):
    await db.refresh_tokens.insert_one({
        "user_id": user_id,
        "token": token,
        "created_at": datetime.utcnow()
    })


# ── Routes ───────────────────────────────────────────────────────────────────

@router.post("/register")
async def register(body: RegisterBody):
    try:
        db = await require_db()

        existing = await db.users.find_one({"email": body.email})
        if existing is not None:
            raise HTTPException(400, "Email already registered")

        result = await db.users.insert_one({
            "email": body.email,
            "name": body.name,
            "password": hash_password(body.password),
            "created_at": datetime.utcnow()
        })

        uid = str(result.inserted_id)
        access, refresh = make_tokens(uid, body.email)
        await save_refresh(db, uid, refresh)

        return {
            "user": {"id": uid, "email": body.email, "name": body.name},
            "accessToken": access,
            "refreshToken": refresh
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Register error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Registration failed: {str(e)}")


@router.post("/login")
async def login(body: LoginBody):
    db = await require_db()
    user = await db.users.find_one({"email": body.email})

    if user is None or not verify_password(body.password, user["password"]):
        raise HTTPException(401, "Invalid email or password")

    uid = str(user["_id"])
    access, refresh = make_tokens(uid, body.email)
    await save_refresh(db, uid, refresh)

    return {
        "user": {"id": uid, "email": user["email"], "name": user.get("name", "")},
        "accessToken": access,
        "refreshToken": refresh
    }


@router.post("/refresh")
async def refresh(body: RefreshBody):
    db = await require_db()

    try:
        payload = decode_token(body.refreshToken)
        if payload.get("type") != "refresh":
            raise ValueError("wrong type")
    except Exception:
        raise HTTPException(401, "Invalid or expired refresh token")

    stored = await db.refresh_tokens.find_one({"token": body.refreshToken})
    if stored is None:
        raise HTTPException(401, "Refresh token revoked or already used")

    # Rotate — delete old, issue new pair
    await db.refresh_tokens.delete_one({"token": body.refreshToken})
    uid   = payload["sub"]
    email = payload["email"]
    access, new_refresh = make_tokens(uid, email)
    await save_refresh(db, uid, new_refresh)

    return {"accessToken": access, "refreshToken": new_refresh}


@router.get("/me")
async def me(token: str = Depends(oauth2)):
    db = await require_db()
    try:
        payload = decode_token(token)
        uid = payload["sub"]
    except Exception:
        raise HTTPException(401, "Invalid token")

    user = await db.users.find_one({"_id": ObjectId(uid)})
    if user is None:
        raise HTTPException(404, "User not found")

    return {"id": str(user["_id"]), "email": user["email"], "name": user.get("name", "")}