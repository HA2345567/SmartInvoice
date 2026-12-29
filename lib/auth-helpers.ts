/**
 * Server-side authentication helpers for API routes
 * Uses JWT tokens and Neon DB for authentication
 */

import { NextRequest } from 'next/server';
import { AuthService,AuthBackendUnavailableError } from './auth';
import { DatabaseService } from './database';

// Helper to extract JWT token from request header or cookies
export function getAuthToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const candidate = authHeader.substring(7).trim();
    if (candidate && candidate !== 'null' && candidate !== 'undefined' && candidate !== 'cookie-session') {
      return candidate;
    }
  }

  const cookieStore = request.cookies;
  const token = cookieStore.get('auth-token')?.value ||
                cookieStore.get('token')?.value ||
                cookieStore.get('sb-access-token')?.value;

  return token || null;
}

// Get user from request - either from Authorization header or cookies
export async function getAuthUser(request: NextRequest): Promise<{
  id: string;
  email: string;
  name?: string;
  company?: string;
  companyAddress?: string;
  companyGST?: string;
  companyPhone?: string;
  companyWebsite?: string;
  avatar?: string;
  aiProvider?: string;
  aiApiKey?: string;
  aiModel?: string;
  aiBaseUrl?: string;
  hasAiApiKey?: boolean;
} | null> {
  try {
    const token = getAuthToken(request);
    if (!token) return null;

    const payload = AuthService.verifyToken(token);
    if (!payload || !payload.userId) return null;

    const rawUserId = payload.userId as any;
    const userId = typeof rawUserId === 'string' ? rawUserId : (rawUserId?.id || rawUserId?.userId);
    if (!userId) return null;

    const user = await AuthService.getUserById(userId);
    if (!user) return null;

    return {
      id: user.id,
      email: user.email || '',
      name: user.name,
      company: user.company,
      companyAddress: user.companyAddress,
      companyGST: user.companyGST,
      companyPhone: user.companyPhone,
      companyWebsite: user.companyWebsite,
      avatar: user.avatar,
      aiProvider: user.aiProvider,
      aiModel: user.aiModel,
      aiBaseUrl: user.aiBaseUrl,
      hasAiApiKey: Boolean(user.aiApiKey),
    };
  } catch (error) {
    if(error instanceof AuthBackendUnavailableError)throw error;
    console.error('Auth error:', error);
    return null;
  }
}
