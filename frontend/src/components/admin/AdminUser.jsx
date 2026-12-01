'use client';

import { createContext, useContext } from 'react';

export const UserCtx = createContext(null);
export const useAdminUser = () => useContext(UserCtx);
