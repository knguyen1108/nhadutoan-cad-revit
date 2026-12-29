import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from .aps_client import APSClient
from .config import Settings
from .db import DB
from .errors import APIError
from .routers import aps, comments, estimate, projects, scenarios


def error(status, code, message):
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status)


def create_app():
    app = FastAPI(title="NhaDuToan API")
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    app.state.settings = settings
    app.state.db = DB(settings.data_dir / "nhadutoan.db")
    app.state.aps = APSClient(settings)
    # tác vụ nền mất khi server tắt: đánh dấu lỗi để người dùng bấm Thử lại
    app.state.db.run("UPDATE projects SET status='error', error_message='Máy chủ đã khởi động lại. Hãy bấm Thử lại.'"
                     " WHERE status IN ('uploading','translating')")
    for module in (aps, projects, estimate, scenarios, comments):
        app.include_router(module.router, prefix="/api")

    @app.exception_handler(APIError)
    def api_error(_: Request, exc: APIError):
        return error(exc.status, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    def invalid(_: Request, exc: RequestValidationError):
        fields = ", ".join(sorted({str(e["loc"][-1]) for e in exc.errors()}))
        return error(422, "VALIDATION_ERROR", f"Dữ liệu chưa hợp lệ: {fields}")

    @app.exception_handler(HTTPException)
    def http_error(_: Request, exc: HTTPException):
        return error(exc.status_code, "HTTP_ERROR", "Yêu cầu không hợp lệ hoặc không tìm thấy.")

    @app.exception_handler(Exception)
    def crash(_: Request, exc: Exception):
        logging.getLogger(__name__).error("Lỗi không mong đợi", exc_info=exc)
        return error(500, "INTERNAL_ERROR", "Máy chủ gặp lỗi. Hãy thử lại.")

    return app


app = create_app()
