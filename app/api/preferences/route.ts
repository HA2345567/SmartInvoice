import {withWorkspaceAccess} from '@/lib/workspace-access';
import {workspaceHandlers} from '@/lib/workspace-api';
export const dynamic='force-dynamic';
const handlers=workspaceHandlers('preferences');
export const GET=withWorkspaceAccess(handlers.list);
export const POST=withWorkspaceAccess(handlers.create);
