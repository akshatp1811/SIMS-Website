import { createContext, use } from 'react';
export const SiteContext = createContext(null);
export const useSite = () => use(SiteContext);
