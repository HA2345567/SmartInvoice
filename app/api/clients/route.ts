import {clientInput} from "@/lib/client-input";
import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { DatabaseService } from '@/lib/database';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function GETHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const clients = await DatabaseService.getClients(user.id);
    return NextResponse.json(clients, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Get clients error:', error);
    return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = clientInput.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid client details", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    const data = parsed.data;
    if (!data || typeof data !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    // Check if client with this email already exists (indexed single-row lookup)
    const exists = await DatabaseService.clientEmailExists(user.id, data.email);
    if (exists) {
      return NextResponse.json({
        error: 'A client with this email already exists'
      }, { status: 409 });
    }

    const client = await DatabaseService.createClient(user.id, {
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      company: data.company?.trim(),
      address: data.address?.trim() || '',
      gstNumber: data.gstNumber?.trim(),
      currency: data.currency || 'USD',
    });

    return NextResponse.json({
      success: true,
      client,
      message: 'Client created successfully'
    });
  } catch (error) {
    console.error('Create client error:', error);
    return NextResponse.json({
      error: 'Failed to create client',
    }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
