'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const rawRedirect = searchParams.get('redirect') || '/dashboard';
    const redirectTarget =
      rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/dashboard';

    refreshUser().then(() => {
      router.replace(redirectTarget);
    });
  }, [searchParams, refreshUser, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: '#08090a' }}>
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="w-10 h-10 animate-spin" style={{ color: '#6e79e8' }} />
        <p className="text-sm font-bold tracking-wide uppercase" style={{ color: '#939ea9' }}>
          Completing sign in...
        </p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center" style={{ background: '#08090a' }}>
          <Loader2 className="w-10 h-10 animate-spin" style={{ color: '#6e79e8' }} />
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
