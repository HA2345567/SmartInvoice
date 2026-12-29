import Link from 'next/link';
import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {AuthService} from '@/lib/auth';
import {isCrmOwner} from '@/lib/product-events';
import OwnerCrm from '@/components/owner/OwnerCrm';

export const dynamic='force-dynamic';
export const metadata={title:'Owner CRM',robots:{index:false,follow:false}};

export default async function PrivateOwnerCrm(){
 const cookieStore=await cookies();
 const token=cookieStore.get('auth-token')?.value||cookieStore.get('token')?.value;
 const identity=token?AuthService.verifyToken(token):null;
 if(!identity)redirect('/auth/login?redirect=%2Fcrm');
 const user=await AuthService.getUserById(identity.userId);
 if(!user)redirect('/auth/login?redirect=%2Fcrm');
 if(!isCrmOwner(user.email))notFound();
 return <main className="min-h-screen bg-[#08090a] px-4 pb-8 text-zinc-200 sm:px-8"><div className="mx-auto max-w-[1440px]"><header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 py-5"><Link href="/" className="text-lg font-semibold tracking-tight text-white">SmartInvoice <span className="ml-2 text-xs font-normal text-zinc-500">Owner console</span></Link><div className="flex items-center gap-4"><span className="hidden text-xs text-zinc-500 sm:inline">{user.name}</span><Link href="/" className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 focus-visible:outline focus-visible:outline-2">Back to website</Link></div></header><OwnerCrm/></div></main>;
}
