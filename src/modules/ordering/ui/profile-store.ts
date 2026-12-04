'use client';
import { createLocalStore } from './local-store';

export interface CustomerProfile { name: string; phone: string; area: string }
const store = createLocalStore<CustomerProfile>('fayhaa_profile_v2', { name: '', phone: '', area: '' });
export const useProfile = store.use;
export const saveProfile = (p: CustomerProfile) => store.set(p);
