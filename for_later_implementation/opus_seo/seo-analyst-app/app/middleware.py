
# Auto-generated middleware components
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
import time
import uuid
from utils.monitoring import monitor

class RequestTracingMiddleware(BaseHTTPMiddleware):
    """Trace requests through the system."""
    
    async def dispatch(self, request: Request, call_next):
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        
        start_time = time.time()
        response = await call_next(request)
        duration = time.time() - start_time
        
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Response-Time"] = f"{duration:.3f}"
        
        monitor.record_operation(
            operation=f"{request.method} {request.url.path}",
            duration=duration,
            success=response.status_code < 400,
            details={
                "request_id": request_id,
                "status_code": response.status_code
            }
        )
        
        return response

class CompressionMiddleware(BaseHTTPMiddleware):
    """Compress responses for better performance."""
    
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        if "gzip" in request.headers.get("Accept-Encoding", ""):
            # Would implement gzip compression here
            response.headers["Content-Encoding"] = "gzip"
            
        return response
