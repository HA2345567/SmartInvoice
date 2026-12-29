import {withRouteParams} from "@/lib/route-params";
import {documentSharing} from '@/lib/document-sharing';
export const dynamic='force-dynamic';
export const GET=withRouteParams(documentSharing('quotes').publicRead);
