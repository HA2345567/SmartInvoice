import {withWorkspaceAccess} from '@/lib/workspace-access';
import {workspaceHandlers} from '@/lib/workspace-api';
export const dynamic='force-dynamic';
const handlers=workspaceHandlers('preferences');
export const GET=withWorkspaceAccess(handlers.get);
export const PUT=withWorkspaceAccess(handlers.update);
export const DELETE=withWorkspaceAccess(handlers.remove);
