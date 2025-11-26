from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..text_processor import text_processor

router = APIRouter()

class TextRequest(BaseModel):
    text: str
    operation: str  # 'lowercase', 'uppercase', 'correct'

class TextResponse(BaseModel):
    original_text: str
    processed_text: str
    operation: str

@router.post("/process-text", response_model=TextResponse)
async def process_text(request: TextRequest):
    try:
        if not request.text.strip():
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        processed_text = ""
        
        if request.operation == "lowercase":
            processed_text = text_processor.to_lowercase(request.text)
        elif request.operation == "uppercase":
            processed_text = text_processor.to_uppercase(request.text)
        elif request.operation == "correct":
            processed_text = text_processor.correct_with_ai(request.text)
        else:
            raise HTTPException(status_code=400, detail="Invalid operation")
        
        return TextResponse(
            original_text=request.text,
            processed_text=processed_text,
            operation=request.operation
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))