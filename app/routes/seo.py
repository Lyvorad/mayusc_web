from fastapi import APIRouter, Response
from datetime import datetime

router = APIRouter()

@router.get("/sitemap.xml")
async def sitemap():
    base_url = "https://mayusc.lat"
    pages = [
        {"url": "", "priority": "1.0", "changefreq": "daily"},
        {"url": "/about", "priority": "0.8", "changefreq": "monthly"},
        {"url": "/privacy", "priority": "0.3", "changefreq": "yearly"},
    ]
    
    sitemap_xml = """<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">"""
    
    for page in pages:
        sitemap_xml += f"""
    <url>
        <loc>{base_url}{page['url']}</loc>
        <lastmod>{datetime.now().strftime('%Y-%m-%d')}</lastmod>
        <changefreq>{page['changefreq']}</changefreq>
        <priority>{page['priority']}</priority>
    </url>"""
    
    sitemap_xml += "\n</urlset>"
    
    return Response(content=sitemap_xml, media_type="application/xml")

@router.get("/robots.txt")
async def robots_txt():
    robots_content = """User-agent: *
Allow: /
Disallow: /admin/

Sitemap: https://mayusc.lat/sitemap.xml"""
    return Response(content=robots_content, media_type="text/plain")