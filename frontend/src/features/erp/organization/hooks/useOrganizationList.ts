'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PaginatedResult } from '../types/organization.types';

export function useOrganizationList<T>(
  fetcher: (
    page: number,
    activeOnly: boolean,
    search: string,
    isActive: boolean | null
  ) => Promise<PaginatedResult<T>>,
  enabled: boolean
) {
  const [data, setData] = useState<PaginatedResult<T> | null>(null);
  const [page, setPage] = useState(1);
  const [activeOnly, setActiveOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher(page, activeOnly, search, isActive);
      if (seq === seqRef.current) {
        setData(result);
      }
    } catch (err) {
      if (seq === seqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load records.');
      }
    } finally {
      if (seq === seqRef.current) {
        setLoading(false);
      }
    }
  }, [enabled, fetcher, page, activeOnly, search, isActive]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const seq = ++seqRef.current;
    fetcher(page, activeOnly, search, isActive)
      .then((result) => {
        if (!cancelled && seq === seqRef.current) {
          setData(result);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled && seq === seqRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load records.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, fetcher, page, activeOnly, search, isActive]);

  return {
    data,
    page,
    setPage,
    activeOnly,
    setActiveOnly: (next: boolean) => {
      setPage(1);
      setActiveOnly(next);
    },
    search,
    setSearch: (next: string) => {
      setPage(1);
      setSearch(next);
    },
    isActive,
    setIsActive: (next: boolean | null) => {
      setPage(1);
      setIsActive(next);
    },
    loading,
    error,
    reload,
  };
}
