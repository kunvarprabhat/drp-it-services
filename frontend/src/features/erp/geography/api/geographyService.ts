import { erpFetch } from '../../api/erpClient.ts';
import type { ApiEnvelope } from '../../auth/types.ts';

export interface CountryItem {
  id: string;
  code: string;
  name: string;
  phone_code: string | null;
  is_active: boolean;
}

export interface StateItem {
  id: string;
  country_id: string;
  code: string;
  name: string;
  is_active: boolean;
}

export interface CityItem {
  id: string;
  state_id: string;
  name: string;
  is_active: boolean;
}

export const geographyService = {
  async listCountries(activeOnly = true): Promise<CountryItem[]> {
    const res = await erpFetch<ApiEnvelope<CountryItem[]>>(
      `/countries?active_only=${String(activeOnly)}`,
      { method: 'GET', suppressErrorToast: true }
    );
    return res.data;
  },

  async listStates(countryId: string, activeOnly = true): Promise<StateItem[]> {
    const res = await erpFetch<ApiEnvelope<StateItem[]>>(
      `/states?country_id=${encodeURIComponent(countryId)}&active_only=${String(activeOnly)}`,
      { method: 'GET', suppressErrorToast: true }
    );
    return res.data;
  },

  async listCities(stateId: string, activeOnly = true): Promise<CityItem[]> {
    const res = await erpFetch<ApiEnvelope<CityItem[]>>(
      `/cities?state_id=${encodeURIComponent(stateId)}&active_only=${String(activeOnly)}`,
      { method: 'GET', suppressErrorToast: true }
    );
    return res.data;
  },
};
