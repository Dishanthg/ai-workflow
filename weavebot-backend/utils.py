import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from dotenv import load_dotenv

load_dotenv()

SECRET = os.getenv("JWT_SECRET", "devsecret").encode("utf-8")
ALGORITHM = "HS256"
ACCESS_MINS = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))
REFRESH_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
ITERATIONS = 200_000
SALT_SIZE = 16
HASH_SIZE = 32


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data.encode("ascii") + padding.encode("ascii"))


def _sign(payload: bytes) -> bytes:
    return hmac.new(SECRET, payload, hashlib.sha256).digest()


def _build_token(data: dict, ttl_seconds: int, token_type: str) -> str:
    now = int(time.time())
    payload = {"iat": now, "exp": now + ttl_seconds, "type": token_type, **data}

    header_segment = _b64url(json.dumps({"alg": ALGORITHM, "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload_segment = _b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_segment}.{payload_segment}".encode("utf-8")
    signature = _b64url(_sign(signing_input))
    return f"{header_segment}.{payload_segment}.{signature}"


def hash_password(plain: str) -> str:
    salt = secrets.token_bytes(SALT_SIZE)
    digest = hashlib.pbkdf2_hmac("sha256", plain.encode("utf-8"), salt, ITERATIONS, dklen=HASH_SIZE)
    return f"pbkdf2_sha256${ITERATIONS}${_b64url(salt)}${_b64url(digest)}"


def verify_password(plain: str, hashed: str) -> bool:
    if not hashed or not hashed.startswith("pbkdf2_sha256$"):
        return False

    try:
        _, iterations, salt_b64, digest_b64 = hashed.split("$", 3)
        salt = _b64url_decode(salt_b64)
        expected = hashlib.pbkdf2_hmac("sha256", plain.encode("utf-8"), salt, int(iterations), dklen=HASH_SIZE)
        return hmac.compare_digest(expected, _b64url_decode(digest_b64))
    except (ValueError, TypeError):
        return False


def create_access_token(data: dict) -> str:
    return _build_token(data, ACCESS_MINS * 60, "access")


def create_refresh_token(data: dict) -> str:
    return _build_token(data, REFRESH_DAYS * 86400, "refresh")


def decode_token(token: str) -> dict:
    header_segment, payload_segment, signature = token.split(".", 2)
    signing_input = f"{header_segment}.{payload_segment}".encode("utf-8")

    if not hmac.compare_digest(_b64url(_sign(signing_input)), signature):
        raise ValueError("Invalid token signature")

    payload = json.loads(_b64url_decode(payload_segment).decode("utf-8"))
    if int(payload["exp"]) < int(time.time()):
        raise ValueError("Token expired")
    return payload