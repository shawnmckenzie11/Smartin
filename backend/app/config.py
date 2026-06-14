# app/config.py
import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseSettings):
    # App Settings
    APP_NAME: str = "Smartin API"
    DEBUG: bool = True
    
    # DB Settings
    DATABASE_URL: str = "sqlite+aiosqlite:///../smartin.db"
    
    # AI Provider Settings
    # Use Anthropic as default, fallback to Mock if key is missing
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
    CLAUDE_MODEL: str = "claude-3-5-sonnet-20241022"
    
    # We allow running in mock mode if no api key is provided
    @property
    def is_mock_ai(self) -> bool:
        return not self.ANTHROPIC_API_KEY

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
