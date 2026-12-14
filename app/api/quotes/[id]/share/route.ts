import {withWorkspaceAccess} from '@/lib/workspace-access';
import {documentSharing} from '@/lib/document-sharing';
export const dynamic='force-dynamic';
const handlers=documentSharing('quotes');
export const POST=withWorkspaceAccess(handlers.share);
export const DELETE=withWorkspaceAccess(handlers.revoke);
