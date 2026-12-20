// Supabase Edge Function: verify-store-purchase
// Verifies Cafe Bazaar (Developer API v2) & Myket in-app purchase receipts server-side,
// prevents replay attacks via UNIQUE(store, purchase_token), and safely credits rewards.
//
// Required Edge Function Secrets (set via Supabase Dashboard or CLI):
//   - SUPABASE_URL
//   - SUPABASE_ANON_KEY
//   - SUPABASE_SERVICE_ROLE_KEY
//   - ANDROID_PACKAGE_NAME        (e.g. ir.haftkhan.rostam)
//   - BAZAAR_ACCESS_TOKEN         (Cafe Bazaar Pishkhan API token)
//   - MYKET_ACCESS_TOKEN          (Myket Developer Panel API token)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const PRODUCT_CATALOG: Record<
  string,
  { coins: number; noshdaru: number; simorghFeathers: number }
> = {
  hero_pack: { coins: 1200, noshdaru: 5, simorghFeathers: 5 },
  coins_small: { coins: 600, noshdaru: 0, simorghFeathers: 0 },
  coins_medium: { coins: 1800, noshdaru: 0, simorghFeathers: 0 },
  coins_mega: { coins: 4500, noshdaru: 0, simorghFeathers: 0 },
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

async function verifyWithCafeBazaar(
  pkg: string,
  sku: string,
  token: string
): Promise<{ valid: boolean; orderId?: string }> {
  const apiKey = Deno.env.get('BAZAAR_ACCESS_TOKEN');
  if (!apiKey) {
    throw new Error('BAZAAR_ACCESS_TOKEN secret is not configured');
  }
  const url = `https://pardakht.cafebazaar.ir/devapi/v2/api/validate/${encodeURIComponent(
    pkg
  )}/inapp/${encodeURIComponent(sku)}/purchases/${encodeURIComponent(token)}/`;
  const res = await fetch(url, {
    headers: { 'CAFEBAZAAR-PISHKHAN-API-SECRET': apiKey },
  });
  if (!res.ok) return { valid: false };
  const data = (await res.json()) as { purchaseState?: number; payload?: string };
  // purchaseState === 0 means Purchased (valid)
  return { valid: data.purchaseState === 0, orderId: data.payload };
}

async function verifyWithMyket(
  pkg: string,
  sku: string,
  token: string
): Promise<{ valid: boolean; orderId?: string }> {
  const accessToken = Deno.env.get('MYKET_ACCESS_TOKEN');
  if (!accessToken) {
    throw new Error('MYKET_ACCESS_TOKEN secret is not configured');
  }
  const url = `https://developer.myket.ir/api/applications/${encodeURIComponent(
    pkg
  )}/purchases/products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    headers: { 'X-Access-Token': accessToken },
  });
  if (!res.ok) return { valid: false };
  const data = (await res.json()) as { purchaseState?: number; developerPayload?: string };
  return { valid: data.purchaseState === 0, orderId: data.developerPayload };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const pkg = Deno.env.get('ANDROID_PACKAGE_NAME') || 'ir.haftkhan.rostam';

    // 1) Authenticate calling user JWT
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    // 2) Validate request payload
    const body = (await req.json()) as {
      store?: string;
      productSku?: string;
      purchaseToken?: string;
    };
    const { store, productSku, purchaseToken } = body;

    if (store !== 'cafebazaar' && store !== 'myket') {
      return jsonResponse({ error: 'Invalid store' }, 400);
    }
    if (!productSku || !(productSku in PRODUCT_CATALOG)) {
      return jsonResponse({ error: 'Unknown product SKU' }, 400);
    }
    if (!purchaseToken || purchaseToken.trim().length < 6) {
      return jsonResponse({ error: 'Invalid purchase token' }, 400);
    }

    const reward = PRODUCT_CATALOG[productSku];

    // 3) Verify directly against official store API
    const verification =
      store === 'cafebazaar'
        ? await verifyWithCafeBazaar(pkg, productSku, purchaseToken)
        : await verifyWithMyket(pkg, productSku, purchaseToken);

    if (!verification.valid) {
      return jsonResponse({ error: 'Purchase receipt could not be verified' }, 402);
    }

    // 4) Record receipt server-side (unique constraint blocks replay attacks)
    const admin = createClient(supabaseUrl, serviceKey);
    const { error: insertErr } = await admin.from('purchase_receipts').insert({
      user_id: user.id,
      store,
      product_sku: productSku,
      purchase_token: purchaseToken,
      order_id: verification.orderId || null,
      coins_granted: reward.coins,
      noshdaru_granted: reward.noshdaru,
      feathers_granted: reward.simorghFeathers,
    });

    if (insertErr) {
      if (insertErr.code === '23505') {
        return jsonResponse({ error: 'Purchase token already redeemed' }, 409);
      }
      return jsonResponse({ error: 'Failed to record receipt' }, 500);
    }

    // 5) Credit player cloud save safely
    const { data: existing } = await admin
      .from('player_saves')
      .select('coins, noshdaru, simorgh_feathers')
      .eq('user_id', user.id)
      .maybeSingle();

    const newCoins = (existing?.coins ?? 200) + reward.coins;
    const newNoshdaru = (existing?.noshdaru ?? 2) + reward.noshdaru;
    const newFeathers = (existing?.simorgh_feathers ?? 2) + reward.simorghFeathers;

    await admin.from('player_saves').upsert({
      user_id: user.id,
      coins: newCoins,
      noshdaru: newNoshdaru,
      simorgh_feathers: newFeathers,
    });

    return jsonResponse({
      verified: true,
      granted: reward,
      balance: {
        coins: newCoins,
        noshdaru: newNoshdaru,
        simorghFeathers: newFeathers,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return jsonResponse({ error: message }, 500);
  }
});
