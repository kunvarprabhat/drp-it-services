'use client';

import { useEffect, useState } from 'react';
import ErpFormField from '../../components/ErpFormField';
import {
  type CityItem,
  type CountryItem,
  type StateItem,
  geographyService,
} from '../api/geographyService';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export interface GeographyFieldsProps {
  idPrefix: string;
  country: string;
  state: string;
  city: string;
  onChangeCountry: (val: string) => void;
  onChangeState: (val: string) => void;
  onChangeCity: (val: string) => void;
}

export default function GeographyFields({
  idPrefix,
  country,
  state,
  city,
  onChangeCountry,
  onChangeState,
  onChangeCity,
}: GeographyFieldsProps) {
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [states, setStates] = useState<StateItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    geographyService
      .listCountries(true)
      .then((list) => {
        if (!cancelled) setCountries(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCountry = countries.find(
    (c) => c.name.toLowerCase() === country.trim().toLowerCase()
  );

  useEffect(() => {
    if (!selectedCountry) return;
    let cancelled = false;
    geographyService
      .listStates(selectedCountry.id, true)
      .then((list) => {
        if (!cancelled) setStates(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedCountry]);

  const selectedState = states.find(
    (s) => s.name.toLowerCase() === state.trim().toLowerCase()
  );

  useEffect(() => {
    if (!selectedState) return;
    let cancelled = false;
    geographyService
      .listCities(selectedState.id, true)
      .then((list) => {
        if (!cancelled) setCities(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedState]);

  const visibleStates = selectedCountry ? states : [];
  const visibleCities = selectedState ? cities : [];

  return (
    <>
      <ErpFormField id={`${idPrefix}-country`} label="Country">
        <select
          id={`${idPrefix}-country`}
          value={country}
          onChange={(e) => {
            onChangeCountry(e.target.value);
            onChangeState('');
            onChangeCity('');
            setStates([]);
            setCities([]);
          }}
          className={INPUT_CLASS}
        >
          <option value="">Select country...</option>
          {countries.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
      </ErpFormField>

      <ErpFormField id={`${idPrefix}-state`} label="State">
        <select
          id={`${idPrefix}-state`}
          value={state}
          disabled={!selectedCountry}
          onChange={(e) => {
            onChangeState(e.target.value);
            onChangeCity('');
            setCities([]);
          }}
          className={`${INPUT_CLASS} disabled:bg-slate-50 disabled:text-slate-400`}
        >
          <option value="">
            {selectedCountry ? 'Select state...' : 'Select country first'}
          </option>
          {visibleStates.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
      </ErpFormField>

      <ErpFormField id={`${idPrefix}-city`} label="City">
        <select
          id={`${idPrefix}-city`}
          value={city}
          disabled={!selectedState}
          onChange={(e) => onChangeCity(e.target.value)}
          className={`${INPUT_CLASS} disabled:bg-slate-50 disabled:text-slate-400`}
        >
          <option value="">
            {selectedState ? 'Select city...' : 'Select state first'}
          </option>
          {visibleCities.map((ct) => (
            <option key={ct.id} value={ct.name}>
              {ct.name}
            </option>
          ))}
        </select>
      </ErpFormField>
    </>
  );
}
