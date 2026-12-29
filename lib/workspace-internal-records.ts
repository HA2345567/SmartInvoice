import {NUMBER_COUNTER_PREFIX} from './document-number-config';

export const PROPOSAL_FINANCIAL_PREFIX='_internal_proposal_financials_';
export const INTERNAL_PREFERENCE_PREFIXES=[NUMBER_COUNTER_PREFIX,PROPOSAL_FINANCIAL_PREFIX];
export function internalPreferenceId(id:string){return INTERNAL_PREFERENCE_PREFIXES.some(prefix=>id.startsWith(prefix));}
