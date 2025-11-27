import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    APP_NAME = "Mayusc"
    APP_VERSION = "1.0.0"
    DESCRIPTION = "Professional Text Tools with AI"
    AUTHOR = "Lyvorad"
    WEBSITE = "https://mayusc.lat"
    
    # API Externa
    CORRECTION_API_URL = "https://textcorapi.onrender.com/correct"
    
    # SEO
    META_DESCRIPTION = "Transform and correct your text with AI-powered tools. Convert to uppercase, lowercase, and AI-powered text correction."
    META_KEYWORDS = "text tools, uppercase, lowercase, text correction, AI text, text converter"
    
    # Configuración
    DEBUG = os.getenv("DEBUG", "False").lower() == "true"

settings = Settings()