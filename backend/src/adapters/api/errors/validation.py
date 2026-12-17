import re
from collections.abc import Mapping, Sequence

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from domain.exceptions import ValidationError as DomainValidationError

# FastAPI prefixes ``loc`` with where the value came from (body, query, path).
_LOC_SOURCES = {"body", "query", "path", "header", "cookie"}


def _field_name(loc: Sequence[object]) -> str:
    parts = [str(part) for part in loc]
    if parts and parts[0] in _LOC_SOURCES:
        parts = parts[1:]
    return ".".join(parts)


def _as_sentence(message: str) -> str:
    text = message.strip()
    if not text:
        return "Invalid value."
    text = text[0].upper() + text[1:]
    return text if text[-1] in ".!?" else f"{text}."


def _error_message(error: Mapping[str, object]) -> str:
    """One validation error, without echoing the submitted value."""
    cause = (error.get("ctx") or {}).get("error")  # type: ignore[union-attr]
    if isinstance(cause, DomainValidationError) and cause.message:
        return _as_sentence(cause.message)

    field = _field_name(error.get("loc") or ())
    name = field.rsplit(".", 1)[-1]
    if error.get("type") == "string_pattern_mismatch":
        message = "has characters that are not allowed"
    else:
        message = str(error.get("msg") or "").removeprefix("Value error, ").strip()
        if name and message.startswith(f"{name}: "):
            message = message[len(name) + 2 :].strip()

    message = _as_sentence(message)
    if name and not re.search(rf"\b{re.escape(name)}\b", message, re.IGNORECASE):
        return f"{name.replace('_', ' ').capitalize()}: {message}"
    return message


async def request_validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """422 with a readable reason instead of pydantic's internal dump.

    The default body echoed ``input`` — including submitted passwords.
    """
    errors = [
        {
            "field": _field_name(error.get("loc") or ()),
            "message": _error_message(error),
        }
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content={
            "detail": " ".join(item["message"] for item in errors),
            "errors": errors,
        },
    )
