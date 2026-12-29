import hashlib
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")


class Settings:
    def __init__(self):
        self.client_id = os.getenv("APS_CLIENT_ID", "").strip()
        self.client_secret = os.getenv("APS_CLIENT_SECRET", "").strip()
        self.data_dir = Path(os.getenv("DATA_DIR") or ROOT / "data")
        self.bucket = os.getenv("APS_BUCKET_KEY", "").strip() or \
            "nhadutoan-" + hashlib.sha1(self.client_id.encode()).hexdigest()[:12]
        self.max_upload = 500 * 1024 * 1024
