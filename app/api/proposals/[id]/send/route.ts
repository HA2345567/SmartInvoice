import { withWorkspaceAccess } from '@/lib/workspace-access';
import { createProposalDelivery } from '@/lib/proposal-delivery';

export const dynamic = 'force-dynamic';
export const POST = withWorkspaceAccess(createProposalDelivery());
