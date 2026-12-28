from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class ContactInquiryRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    company: str | None = Field(default=None, max_length=120)
    service: str = Field(default="General Inquiry", max_length=120)
    budget: str | None = Field(default=None, max_length=60)
    message: str = Field(..., min_length=5, max_length=3000)


class ContactInquiryData(BaseModel):
    id: str
    createdAt: datetime


class NewsletterRequest(BaseModel):
    email: EmailStr
