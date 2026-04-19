import os

from slowapi import Limiter
from slowapi.util import get_remote_address


def _default_storage_uri() -> str:
    return os.getenv("REDIS_URL", "redis://localhost:6379/0")


limiter = Limiter(key_func=get_remote_address, storage_uri=_default_storage_uri())

