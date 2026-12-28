# DRP IT Services Backend — Naming Conventions

- **Packages & Folders**: `snake_case` (e.g., `use_cases`, `value_objects`, `rate_limit`)
- **Python Modules & Files**: `snake_case.py`, named after their specific responsibility (e.g., `inquiry_model.py`, `inquiry_repository.py`, `tenant_context.py`, `api_response.py`, `exception_handlers.py`)
- **Classes & Pydantic Schemas**: `PascalCase` (e.g., `ContactInquiry`, `SubmitInquiryUseCase`, `ContactInquiryRequest`)
- **Functions, Methods & Variables**: `snake_case` (e.g., `get_website_repository`, `submit_contact_inquiry`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `API_V1_PREFIX`, `COMPANY_EMAIL`)
- **Test Files**: `test_<subject>.py` inside `tests/unit/` or `tests/api/`
- **No Empty Placeholder Folders**: Only create folders when files exist for them.
