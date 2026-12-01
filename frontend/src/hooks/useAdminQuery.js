'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi } from '@/services/api';

/** GET an admin endpoint through the proxy. Pass `null` to skip. Handles loading, errors, reload and session expiry. */
export function useAdminQuery(path) {
  const [state, setState] = useState({ data: null, error: null, loading: !!path });
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!path) return;
    const mine = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await adminApi.get(path);
      if (mine === seq.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (error.status === 401) { window.location.href = '/admin/login'; return; }
      if (mine === seq.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, [path]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

export function qs(params) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== false)).toString();
  return s ? `?${s}` : '';
}
