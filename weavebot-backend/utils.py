from jose import jwt, JWTError
from passlib.context import CryptContext
from datetime import datetime, timedelta
from dotenv import load_dotenv
import os

load_dotenv()

SECRET        = os.getenv("JWT_SECRET", "devsecret")
ALGORITHM     = "HS256"
ACCESS_MINS   = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 15))
REFRESH_DAYS  = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", 7))

pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(plain: str) -> str:
    return pwd.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd.verify(plain, hashed)

def create_access_token(data: dict) -> str:
    payload = {**data, "exp": datetime.utcnow() + timedelta(minutes=ACCESS_MINS), "type": "access"}
    return jwt.encode(payload, SECRET, algorithm=ALGORITHM)

def create_refresh_token(data: dict) -> str:
    payload = {**data, "exp": datetime.utcnow() + timedelta(days=REFRESH_DAYS), "type": "refresh"}
    return jwt.encode(payload, SECRET, algorithm=ALGORITHM)

def decode_token(token: str) -> dict:
    return jwt.decode(token, SECRET, algorithms=[ALGORITHM])