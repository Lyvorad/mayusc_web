import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    APP_NAME: str = "Mayusc"
    APP_VERSION: str = "1.0.0"
    DESCRIPTION: str = "Professional Text Tools with AI"
    
    # API Externa de Corrección
    CORRECTION_API_URL: str = "https://textcorapi.onrender.com/correct"
    
    # Configuración para producción
    DEBUG: bool = os.getenv("DEBUG", "False").lower() == "true"
    
settings = Settings()