from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from drp.modules.auth.presentation.dependencies import (
    get_current_principal,
    require_permissions,
)
from drp.modules.geography.application.services.geography_service import GeographyService
from drp.modules.geography.presentation.dependencies import get_geography_service
from drp.modules.geography.presentation.schemas import (
    CityResponse,
    CountryResponse,
    CreateCityRequest,
    CreateCountryRequest,
    CreateStateRequest,
    StateResponse,
    UpdateCityRequest,
    UpdateCountryRequest,
    UpdateStateRequest,
)
from drp.shared.responses.api_response import ApiResponse

geography_router = APIRouter(
    tags=["Geography Masters"],
    dependencies=[Depends(get_current_principal)],
)


# --- Countries ---


@geography_router.get("/countries", response_model=ApiResponse[list[CountryResponse]])
async def list_countries(
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=100),
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[list[CountryResponse]]:
    items = await service.list_countries(active_only=active_only, search=search)
    return ApiResponse(data=[CountryResponse.model_validate(c) for c in items])


@geography_router.post(
    "/countries",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[CountryResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def create_country(
    payload: CreateCountryRequest,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[CountryResponse]:
    country = await service.create_country(
        code=payload.code, name=payload.name, phone_code=payload.phone_code
    )
    return ApiResponse(data=CountryResponse.model_validate(country))


@geography_router.get(
    "/countries/{country_id}", response_model=ApiResponse[CountryResponse]
)
async def get_country(
    country_id: UUID,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[CountryResponse]:
    return ApiResponse(data=CountryResponse.model_validate(await service.get_country(country_id)))


@geography_router.patch(
    "/countries/{country_id}",
    response_model=ApiResponse[CountryResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def update_country(
    country_id: UUID,
    payload: UpdateCountryRequest,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[CountryResponse]:
    country = await service.update_country(
        country_id,
        name=payload.name,
        phone_code=payload.phone_code,
        is_active=payload.is_active,
    )
    return ApiResponse(data=CountryResponse.model_validate(country))


# --- States ---


@geography_router.get("/states", response_model=ApiResponse[list[StateResponse]])
async def list_states(
    country_id: UUID | None = Query(default=None),
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=100),
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[list[StateResponse]]:
    items = await service.list_states(
        country_id=country_id, active_only=active_only, search=search
    )
    return ApiResponse(data=[StateResponse.model_validate(s) for s in items])


@geography_router.post(
    "/states",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[StateResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def create_state(
    payload: CreateStateRequest,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[StateResponse]:
    state = await service.create_state(
        country_id=payload.country_id, code=payload.code, name=payload.name
    )
    return ApiResponse(data=StateResponse.model_validate(state))


@geography_router.get("/states/{state_id}", response_model=ApiResponse[StateResponse])
async def get_state(
    state_id: UUID,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[StateResponse]:
    return ApiResponse(data=StateResponse.model_validate(await service.get_state(state_id)))


@geography_router.patch(
    "/states/{state_id}",
    response_model=ApiResponse[StateResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def update_state(
    state_id: UUID,
    payload: UpdateStateRequest,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[StateResponse]:
    state = await service.update_state(
        state_id, name=payload.name, is_active=payload.is_active
    )
    return ApiResponse(data=StateResponse.model_validate(state))


# --- Cities ---


@geography_router.get("/cities", response_model=ApiResponse[list[CityResponse]])
async def list_cities(
    state_id: UUID | None = Query(default=None),
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=100),
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[list[CityResponse]]:
    items = await service.list_cities(
        state_id=state_id, active_only=active_only, search=search
    )
    return ApiResponse(data=[CityResponse.model_validate(c) for c in items])


@geography_router.post(
    "/cities",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[CityResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def create_city(
    payload: CreateCityRequest,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[CityResponse]:
    city = await service.create_city(state_id=payload.state_id, name=payload.name)
    return ApiResponse(data=CityResponse.model_validate(city))


@geography_router.get("/cities/{city_id}", response_model=ApiResponse[CityResponse])
async def get_city(
    city_id: UUID,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[CityResponse]:
    return ApiResponse(data=CityResponse.model_validate(await service.get_city(city_id)))


@geography_router.patch(
    "/cities/{city_id}",
    response_model=ApiResponse[CityResponse],
    dependencies=[Depends(require_permissions("company:update"))],
)
async def update_city(
    city_id: UUID,
    payload: UpdateCityRequest,
    service: GeographyService = Depends(get_geography_service),
) -> ApiResponse[CityResponse]:
    city = await service.update_city(
        city_id, name=payload.name, is_active=payload.is_active
    )
    return ApiResponse(data=CityResponse.model_validate(city))
