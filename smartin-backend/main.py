import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db.database import init_tables
from routers.ingest import router as ingest_router

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing SQLite database tables...")
    try:
        await init_tables()
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
    yield
    logger.info("Shutting down backend...")

app = FastAPI(
    title="Smartin Ingest API",
    description="FastAPI Ingestion Endpoint for Smartin Outlook & Gmail Add-ins",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for plugin hosting subdomains
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount ingest endpoint router
app.include_router(ingest_router)
