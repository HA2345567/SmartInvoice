import {NextRequest,NextResponse} from 'next/server';
import {getWorkspaceUser} from './workspace-access';
import {BillingError} from './subscription-billing';
import {PaymentConfigurationError} from './payment-service';
export async function billingOwner(req:NextRequest,authenticate=getWorkspaceUser){
 if(req.method!=='GET'&&req.method!=='HEAD'){const origin=req.headers.get('origin');const expected=new URL(process.env.NEXT_PUBLIC_APP_URL||req.url).origin;if(origin&&origin!==expected)throw new BillingError('Cross-origin billing requests are not allowed',403);}
 const user=await authenticate(req);if(!user)throw new BillingError('Unauthorized',401);if(user.workspaceRole!=='owner')throw new BillingError('Only the workspace owner can manage billing',403);return user;
}
export function billingFailure(error:unknown){return NextResponse.json({error:error instanceof PaymentConfigurationError?'Monthly billing is not configured':error instanceof BillingError?error.message:'Unable to complete billing operation. Reconciliation may be required.'},{status:error instanceof PaymentConfigurationError?503:error instanceof BillingError?error.status:502,headers:{'Cache-Control':'private, no-store'}});}
