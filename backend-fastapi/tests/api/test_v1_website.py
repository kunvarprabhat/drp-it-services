from fastapi.testclient import TestClient

from drp.main import app
from drp.modules.website.infrastructure.repositories.inquiry_repository import (
    InMemoryWebsiteRepository,
)
from drp.modules.website.presentation.dependencies import get_website_repository

_test_repo = InMemoryWebsiteRepository()
app.dependency_overrides[get_website_repository] = lambda: _test_repo
client = TestClient(app)


def test_root_and_health_v1():
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["docs"] == "/api/v1/docs"

    health = client.get("/api/v1/health")
    assert health.status_code == 200
    body = health.json()
    assert body["status"] == "ok"
    assert body["service"] == "DRP IT Services API"


def test_company_profile_v1():
    response = client.get("/api/v1/company")
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["email"] == "contactdrpits@gmail.com"
    assert body["data"]["phone"] == "+91 88699 25907"


def test_contact_inquiry_v1_success():
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "Aarav Mehta",
            "email": "aarav@example.com",
            "phone": "+91 98765 00000",
            "company": "Mehta Clinics",
            "service": "Web & Mobile App Development",
            "budget": "₹70k–₹2L",
            "message": "Need a clinic portal with WhatsApp reminders.",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["success"] is True
    assert body["data"]["id"].startswith("INQ-")


def test_contact_inquiry_v1_validation_error_envelope():
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "A",
            "email": "invalid-email",
            "message": "hi",
        },
    )
    assert response.status_code == 422
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "VALIDATION_ERROR"


def test_newsletter_v1_success():
    response = client.post(
        "/api/v1/newsletter",
        json={"email": "subscriber@example.com"},
    )
    assert response.status_code == 201
    assert response.json()["success"] is True
