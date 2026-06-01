from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import create_db_and_tables
from app.routers import admin, auth, courses, labs, lms, payments, progress, users, waitlist

settings = get_settings()

app = FastAPI(
    title="RoboForge API",
    version="1.0.0",
    description="Robotics LMS API with course access control, progress tracking, and Razorpay payments.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.backend_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    create_db_and_tables()


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "roboforge-api"}


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(courses.router)
app.include_router(progress.router)
app.include_router(payments.router)
app.include_router(labs.router)
app.include_router(labs.admin_router)
app.include_router(admin.router)
app.include_router(waitlist.router)
app.include_router(lms.router)
app.include_router(lms.admin_router)
