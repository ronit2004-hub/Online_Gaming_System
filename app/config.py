import os
from dotenv import load_dotenv

load_dotenv()


def normalize_database_url(raw_url: str | None) -> str:
    if not raw_url:
        return "sqlite:///./local_gaming_dev.db"
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    return url


APP_NAME = os.getenv("APP_NAME", "ArcadeVerse Online Gaming Platform")
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
DATABASE_URL = normalize_database_url(os.getenv("DATABASE_URL"))
