import hashlib
import hmac
import secrets


class TokenManager:
    @staticmethod
    def generate_secure_token(length: int = 32) -> str:
        return secrets.token_urlsafe(length)

    @staticmethod
    def hash_token(token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    @staticmethod
    def verify_token(plain_token: str, hashed_token: str) -> bool:
        if not plain_token or not hashed_token:
            return False

        if isinstance(hashed_token, bytes):
            hashed_token = hashed_token.decode("utf-8")

        return hmac.compare_digest(TokenManager.hash_token(plain_token), hashed_token)
