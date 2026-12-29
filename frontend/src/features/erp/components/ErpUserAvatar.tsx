'use client';

import { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/lib/api/httpClient';
import { tokenStore } from '@/features/erp/auth/tokenStore';

export interface ErpUserAvatarProps {
  photoUrl?: string | null;
  name?: string | null;
  email?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const DEFAULT_AVATAR_FALLBACK_SRC = '/drp-logo-mark.png';

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-6 w-6 rounded-md',
  md: 'h-9 w-9 rounded-lg',
  lg: 'h-16 w-16 rounded-xl',
};

const FALLBACK_PADDING: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'p-0.5',
  md: 'p-1',
  lg: 'p-2',
};

export default function ErpUserAvatar({
  photoUrl,
  name,
  email,
  size = 'sm',
  className = '',
}: ErpUserAvatarProps) {
  const [loaded, setLoaded] = useState<{ source: string; objectUrl: string } | null>(null);

  useEffect(() => {
    if (!photoUrl) {
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    const token = tokenStore.getAccessToken();
    const fullUrl = photoUrl.startsWith('http')
      ? photoUrl
      : `${API_BASE_URL.replace(/\/$/, '')}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;

    fetch(fullUrl, {
      method: 'GET',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error('avatar load failed');
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setLoaded({ source: photoUrl, objectUrl: createdUrl });
      })
      .catch(() => {
        if (!cancelled) setLoaded(null);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [photoUrl]);

  const objectUrl = photoUrl && loaded?.source === photoUrl ? loaded.objectUrl : null;
  const sizeClass = SIZE_CLASSES[size];

  if (objectUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={objectUrl}
        alt={name || email || 'User avatar'}
        className={`shrink-0 border border-slate-200 bg-slate-100 object-cover ${sizeClass} ${className}`}
      />
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={DEFAULT_AVATAR_FALLBACK_SRC}
      alt={name || email || 'DRP IT Services'}
      className={`shrink-0 border border-slate-200 bg-white object-contain ${sizeClass} ${FALLBACK_PADDING[size]} ${className}`}
    />
  );
}
