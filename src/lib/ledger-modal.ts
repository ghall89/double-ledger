import { createContext } from 'svelte';
import type { LedgerSummary } from './types.ts';

export type LedgerModal = {
	open: (ledger?: LedgerSummary) => void;
};

export const [getLedgerModal, setLedgerModal] = createContext<LedgerModal>();
