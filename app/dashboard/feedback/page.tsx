import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthService } from '@/lib/auth';
import { DatabaseService } from '@/lib/database';

function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.toLowerCase();
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length > 0) {
    return configured.includes(lower);
  }
  return lower.endsWith('@smartinvoice.com') || lower.endsWith('@smartinvoice.dev');
}

export default async function FeedbackAdminPage() {
  const cookieStore = cookies();
  const token = cookieStore.get('auth-token')?.value || cookieStore.get('token')?.value;
  const decoded = token ? AuthService.verifyToken(token) : null;
  const user = decoded?.userId ? await AuthService.getUserById(decoded.userId) : null;

  if (!user) {
    redirect('/auth/login?redirect=/dashboard/feedback');
  }
  if (!isAdminEmail(user.email)) {
    redirect('/dashboard');
  }

  const feedback = await DatabaseService.getAllFeedback();
  return (
    <div className="workspace-page min-w-0 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">User Feedback</h1>
      <div className="space-y-6">
        {feedback.length === 0 && <p className="text-gray-500">No feedback yet.</p>}
        {feedback.map((fb: any) => (
          <div key={fb.id} className="p-4 rounded-lg border border-green-500/30 bg-green-900/10">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm px-2 py-1 rounded bg-green-500/20 text-green-700 font-semibold">{fb.type}</span>
              <span className="text-yellow-500 font-bold">{'★'.repeat(fb.rating || 0)}</span>
              <span className="text-xs text-gray-400 ml-auto">{fb.createdAt ? new Date(fb.createdAt).toLocaleString() : ''}</span>
            </div>
            <div className="font-bold text-lg mb-1">{fb.title}</div>
            <div className="text-gray-200 mb-2">{fb.description}</div>
            {fb.category && <div className="text-xs text-green-400 mb-1">Category: {fb.category}</div>}
            {fb.email && <div className="text-xs text-blue-400">Email: {fb.email}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
