from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class _OrmSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class CountryResponse(_OrmSchema):
    id: UUID
    code: str
    name: str
    phone_code: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CreateCountryRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=8)
    name: str = Field(..., min_length=2, max_length=100)
    phone_code: str | None = Field(default=None, max_length=16)


class UpdateCountryRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    phone_code: str | None = Field(default=None, max_length=16)
    is_active: bool | None = None


class StateResponse(_OrmSchema):
    id: UUID
    country_id: UUID
    code: str
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CreateStateRequest(BaseModel):
    country_id: UUID
    code: str = Field(..., min_length=2, max_length=16)
    name: str = Field(..., min_length=2, max_length=100)


class UpdateStateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    is_active: bool | None = None


class CityResponse(_OrmSchema):
    id: UUID
    state_id: UUID
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CreateCityRequest(BaseModel):
    state_id: UUID
    name: str = Field(..., min_length=2, max_length=100)


class UpdateCityRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    is_active: bool | None = None
