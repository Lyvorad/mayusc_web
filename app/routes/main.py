from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates

router = APIRouter()
templates = Jinja2Templates(directory="templates")

@router.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse("index.html", {
        "request": request,
        "title": "Mayusc - Professional Text Tools",
        "description": "Transform and correct your text with AI-powered tools",
        "canonical_url": "https://mayusc.lat/"
    })

@router.get("/about", response_class=HTMLResponse)
async def about(request: Request):
    return templates.TemplateResponse("about.html", {
        "request": request,
        "title": "About - Mayusc",
        "description": "Learn more about Mayusc text tools and Lyvorad",
        "canonical_url": "https://mayusc.lat/about"
    })

@router.get("/privacy", response_class=HTMLResponse)
async def privacy(request: Request):
    return templates.TemplateResponse("privacy.html", {
        "request": request,
        "title": "Privacy Policy - Mayusc",
        "description": "Privacy policy for Mayusc text tools",
        "canonical_url": "https://mayusc.lat/privacy"
    })