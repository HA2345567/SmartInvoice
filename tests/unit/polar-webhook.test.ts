import { describe, expect, it } from 'bun:test';
import crypto from 'crypto';
import {
  mapPolarSubscriptionToBilling,
  processPolarWebhookEvent,
  resolvePlanByProductId,
  resolveOwnerIdFromPolar,
} from '../../lib/polar';
import { subscriptionEntitled } from '../../lib/subscription-billing';
import { webhooks } from '@polar-sh/sdk/2027-01';

const SOLO_PRODUCT_ID = '55d3e3d8-ee59-48aa-8cab-827ade2e5316';
const TEAM_PRODUCT_ID = '658e42c1-9c82-42d0-80f5-68b42e747485';

function createMockDb(users: Array<{ id: string; email: string }>) {
  const records = new Map<string, any>();
  const key = (userId: string, kind: string, id: string) => `${userId}:${kind}:${id}`;

  return {
    records,
    user: {
      findUnique: async ({ where }: any) => {
        if (where.id) return users.find((u) => u.id === where.id) ?? null;
        if (where.email) {
          return users.find((u) => u.email.toLowerCase() === where.email.toLowerCase()) ?? null;
        }
        return null;
      },
    },
    workspaceRecord: {
      findUnique: async ({ where }: any) => {
        const k = where.userId_kind_id;
        return records.get(key(k.userId, k.kind, k.id)) ?? null;
      },
      findFirst: async ({ where }: any) => {
        for (const [k, row] of Array.from(records.entries())) {
          if (
            k.includes(`:${where.kind}:${where.id}`) &&
            where.data?.path?.[0] === 'polarCustomerId' &&
            row.data?.polarCustomerId === where.data.equals
          ) {
            return { userId: row.userId };
          }
        }
        return null;
      },
      create: async ({ data }: any) => {
        const row = { ...data, version: 1 };
        records.set(key(data.userId, data.kind, data.id), row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const k = where.userId_kind_id;
        const existing = records.get(key(k.userId, k.kind, k.id));
        const next = {
          ...existing,
          data: data.data,
          version: (existing?.version ?? 1) + 1,
        };
        records.set(key(k.userId, k.kind, k.id), next);
        return next;
      },
    },
    $executeRaw: async () => {},
    $transaction: async function (fn: any) {
      return fn(this);
    },
  };
}

describe('Polar billing integration', () => {
  it('resolves Solo and Team products correctly', () => {
    expect(resolvePlanByProductId(SOLO_PRODUCT_ID)?.id).toBe('solo');
    expect(resolvePlanByProductId(SOLO_PRODUCT_ID)?.amount).toBe(700);
    expect(resolvePlanByProductId(TEAM_PRODUCT_ID)?.id).toBe('team');
    expect(resolvePlanByProductId(TEAM_PRODUCT_ID)?.amount).toBe(1500);
    expect(resolvePlanByProductId('unknown-product')).toBeNull();
  });

  it('maps active Polar subscription to entitled WorkspaceRecord billing shape', () => {
    const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const snapshot = mapPolarSubscriptionToBilling({
      id: 'sub_polar_123',
      status: 'active',
      customer_id: 'cust_123',
      product_id: SOLO_PRODUCT_ID,
      current_period_end: future,
      cancel_at_period_end: false,
    });

    expect(snapshot.provider).toBe('polar');
    expect(snapshot.planId).toBe('solo');
    expect(snapshot.planVerified).toBe(true);
    expect(subscriptionEntitled(snapshot)).toBe(true);
  });

  it('handles subscription.active, deduplicates webhook-id, and revokes on customer.deleted', async () => {
    const db = createMockDb([{ id: 'user-1', email: 'owner@smartinvoice.dev' }]);
    const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const activeEvent = {
      type: 'subscription.active',
      data: {
        id: 'sub_1',
        status: 'active',
        customer_id: 'cust_1',
        product_id: TEAM_PRODUCT_ID,
        current_period_end: future,
        cancel_at_period_end: false,
        customer: {
          id: 'cust_1',
          email: 'owner@smartinvoice.dev',
          external_id: 'user-1',
        },
        metadata: { ownerId: 'user-1' },
      },
    } as unknown as webhooks.WebhookPayload;
    let active=true,calls=0;
    const client={customers:{getStateExternal:async()=>{calls++;if(!active)throw Object.assign(new Error('Deleted'),{statusCode:404});return {id:'cust_1',external_id:'user-1',active_subscriptions:[{...(activeEvent.data as any),amount:1500,currency:'usd',recurring_interval:'month'}]};}}};
    const first = await processPolarWebhookEvent(db, 'msg_001', activeEvent,client);
    expect(first.handled).toBe(true);
    expect(first.duplicate).toBeUndefined();
    expect(subscriptionEntitled(db.records.get('user-1:billing:current').data)).toBe(true);

    // Duplicate delivery with same webhook-id should be skipped
    const duplicate = await processPolarWebhookEvent(db, 'msg_001', activeEvent,client);
    expect(duplicate.handled).toBe(true);
    expect(duplicate.duplicate).toBe(true);
    expect(calls).toBe(1);

    // Customer deleted revokes Polar entitlement
    const deleteEvent = {
      type: 'customer.deleted',
      data: {
        id: 'cust_1',
        email: 'owner@smartinvoice.dev',
        external_id: 'user-1',
      },
    } as unknown as webhooks.WebhookPayload;

    active=false;
    const deleted = await processPolarWebhookEvent(db, 'msg_002', deleteEvent,client);
    expect(deleted.handled).toBe(true);
    expect(deleted.status).toBe('revoked');
    expect(subscriptionEntitled(db.records.get('user-1:billing:current').data)).toBe(false);
  });

  it('does not bind billing by email or conflicting customer metadata',async()=>{
    const db=createMockDb([{id:'owner',email:'owner@smartinvoice.dev'}]);
    expect(await resolveOwnerIdFromPolar(db,{customerEmail:'owner@smartinvoice.dev'})).toBeNull();
    expect(await resolveOwnerIdFromPolar(db,{externalCustomerId:'owner',metadataOwnerId:'foreign'})).toBeNull();
  });

  it('uses current provider state instead of trusting a delayed active event',async()=>{
    const db=createMockDb([{id:'owner',email:'owner@smartinvoice.dev'}]);
    db.records.set('owner:billing:current',{userId:'owner',kind:'billing',id:'current',version:1,data:{provider:'polar',status:'active',planVerified:true,currentEnd:Math.floor(Date.now()/1000)+86400}});
    const event={type:'subscription.active',data:{id:'old-sub',customer:{id:'customer',external_id:'owner'},product_id:SOLO_PRODUCT_ID,status:'active'}} as any;
    await processPolarWebhookEvent(db,'delayed',event,{customers:{getStateExternal:async()=>({id:'customer',external_id:'owner',active_subscriptions:[]})}});
    expect(subscriptionEntitled(db.records.get('owner:billing:current').data)).toBe(false);
    await expect(processPolarWebhookEvent(db,'foreign-state',event,{customers:{getStateExternal:async()=>({id:'customer',external_id:'foreign',active_subscriptions:[]})}})).rejects.toThrow('does not match');
  });

  it('validates Standard Webhooks HMAC signatures via @polar-sh/sdk/2027-01', async () => {
    const rawSecret = crypto.randomBytes(24).toString('base64');
    const webhookSecret = `whsec_${rawSecret}`;
    const webhookId = 'msg_test_sig_1';
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const payload = JSON.stringify({
      type: 'subscription.created',
      timestamp: new Date().toISOString(),
      data: {
        id: 'sub_sig',
        status: 'incomplete',
      },
    });

    const signedContent = `${webhookId}.${timestamp}.${payload}`;
    const signature = crypto
      .createHmac('sha256', Buffer.from(rawSecret, 'base64'))
      .update(signedContent)
      .digest('base64');

    const event = await webhooks.validateEvent(
      payload,
      {
        'webhook-id': webhookId,
        'webhook-timestamp': timestamp,
        'webhook-signature': `v1,${signature}`,
      },
      webhookSecret
    );
    expect(event.type).toBe('subscription.created');

    await expect(
      webhooks.validateEvent(
        payload,
        {
          'webhook-id': webhookId,
          'webhook-timestamp': timestamp,
          'webhook-signature': 'v1,invalid_signature',
        },
        webhookSecret
      )
    ).rejects.toThrow();
  });
});
