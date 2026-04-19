import os

from celery import Celery
celery_app = Celery(
    "tonjackpot",
    broker=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
    backend=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
    include=["celery_app.tasks"],
)

celery_app.conf.update(
    timezone=os.getenv("CELERY_TIMEZONE", "UTC"),
    beat_schedule={
        "send-daily-bonus": {
            "task": "celery_app.tasks.send_daily_bonus",
            "schedule": 86400.0,
        }
    },
)
