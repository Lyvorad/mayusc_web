import requests
from .config import settings

class TextProcessor:
    @staticmethod
    def to_lowercase(text: str) -> str:
        return text.lower()
    
    @staticmethod
    def to_uppercase(text: str) -> str:
        return text.upper()
    
    @staticmethod
    def correct_with_ai(text: str) -> str:
        """Corrige texto usando la API externa"""
        try:
            response = requests.post(
                settings.CORRECTION_API_URL,
                json={"text": text},
                timeout=30
            )
            
            if response.status_code == 200:
                return response.text
            else:
                raise Exception(f"API error: {response.status_code}")
                
        except requests.exceptions.Timeout:
            raise Exception("Correction API timeout")
        except requests.exceptions.RequestException as e:
            raise Exception(f"External API error: {str(e)}")

text_processor = TextProcessor()