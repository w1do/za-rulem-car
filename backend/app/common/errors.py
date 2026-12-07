import logging
from enum import StrEnum
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)


class ErrorCode(StrEnum):
    unauthorized = "unauthorized"
    forbidden = "forbidden"
    subscription_required = "subscription_required"
    not_found = "not_found"
    validation_failed = "validation_failed"
    conflict = "conflict"
    rate_limited = "rate_limited"
    internal = "internal"


class ErrorDetail(BaseModel):
    code: str = Field(description="Машинный код ошибки из конверта")
    message: str = Field(description="Текст ошибки для человека")
    details: Any = Field(default=None, description="Детали: список полей или контекст ошибки")


class ErrorEnvelope(BaseModel):
    error: ErrorDetail


class DomainError(Exception):
    code: ErrorCode = ErrorCode.internal
    status_code: int = 500
    message: str = "Внутренняя ошибка"

    def __init__(self, message: str | None = None, details: Any = None) -> None:
        self.message = message or type(self).message
        self.details = details
        super().__init__(self.message)


class UnauthorizedError(DomainError):
    code = ErrorCode.unauthorized
    status_code = 401
    message = "Требуется авторизация"


class ForbiddenError(DomainError):
    code = ErrorCode.forbidden
    status_code = 403
    message = "Недостаточно прав"


class SubscriptionRequiredError(DomainError):
    code = ErrorCode.subscription_required
    status_code = 402
    message = "Требуется активная подписка исполнителя"


class NotFoundError(DomainError):
    code = ErrorCode.not_found
    status_code = 404
    message = "Объект не найден"


class ValidationFailedError(DomainError):
    code = ErrorCode.validation_failed
    status_code = 422
    message = "Некорректные данные запроса"


class ConflictError(DomainError):
    code = ErrorCode.conflict
    status_code = 409
    message = "Действие конфликтует с текущим состоянием"


class RateLimitedError(DomainError):
    code = ErrorCode.rate_limited
    status_code = 429
    message = "Слишком много запросов, повторите позже"


class UpstreamError(DomainError):
    code = ErrorCode.internal
    status_code = 502
    message = "Внешний сервис недоступен, повторите позже"


_STATUS_CODES: dict[int, ErrorCode] = {
    400: ErrorCode.validation_failed,
    401: ErrorCode.unauthorized,
    402: ErrorCode.subscription_required,
    403: ErrorCode.forbidden,
    404: ErrorCode.not_found,
    409: ErrorCode.conflict,
    422: ErrorCode.validation_failed,
    429: ErrorCode.rate_limited,
}

_STATUS_DESCRIPTIONS: dict[int, str] = {
    401: "unauthorized — нет или истекла сессия",
    402: "subscription_required — нет активной подписки",
    403: "forbidden — нет роли или пройденной верификации",
    404: "not_found — объект не найден",
    409: "conflict — действие невозможно в текущем состоянии",
    422: "validation_failed — ошибки по полям в details",
    429: "rate_limited — превышен лимит запросов",
}


def error_responses(*statuses: int) -> dict[int | str, dict[str, Any]]:
    return {
        status: {"model": ErrorEnvelope, "description": _STATUS_DESCRIPTIONS[status]}
        for status in statuses
    }


def _envelope(status_code: int, code: ErrorCode, message: str, details: Any) -> JSONResponse:
    payload = ErrorEnvelope(
        error=ErrorDetail(code=code.value, message=message, details=details)
    ).model_dump()
    return JSONResponse(status_code=status_code, content=payload)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    async def handle_domain_error(_: Request, exc: DomainError) -> JSONResponse:
        return _envelope(exc.status_code, exc.code, exc.message, exc.details)

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        details = [
            {
                "field": ".".join(
                    str(part) for part in error["loc"] if part not in ("body", "query")
                ),
                "message": error["msg"],
            }
            for error in exc.errors()
        ]
        return _envelope(422, ErrorCode.validation_failed, ValidationFailedError.message, details)

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = _STATUS_CODES.get(exc.status_code, ErrorCode.internal)
        message = str(exc.detail) if exc.detail else ErrorCode(code).value
        return _envelope(exc.status_code, code, message, None)

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
        return _envelope(500, ErrorCode.internal, "Внутренняя ошибка сервера", None)
