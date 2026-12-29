import { useContext } from 'react';
import type { ConfirmId } from '../store/types/settings';
import { AppContext } from './app-context';

/** Whether action `id` asks before it happens (Menu, Confirmations). It does outside the app shell. */
export const useAsksFirst = (id: ConfirmId): boolean =>
  useContext(AppContext)?.settings.confirm[id] ?? true;
