from typing import Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standardized success response envelope."""

    success: bool = True
    message: str | None = None
    data: T | None = None


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: dict | None = None


class ErrorResponse(BaseModel):
    """Standardized error response envelope."""

    success: bool = False
    error: ErrorDetail
