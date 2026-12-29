import {withRouteParams} from "@/lib/route-params";
import { createPublicProposal } from '@/lib/proposal-public';
export const dynamic = 'force-dynamic';
const handlers = createPublicProposal();
export const GET=withRouteParams(handlers.GET);
export const POST=withRouteParams(handlers.POST);
