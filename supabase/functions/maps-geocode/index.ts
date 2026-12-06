import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_maps';
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Signed-in users only: turns GPS coordinates into a street address via Google Geocoding.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL'), anon = Deno.env.get('SUPABASE_ANON_KEY');
  const lovableKey = Deno.env.get('LOVABLE_API_KEY'), mapsKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
  if (!url || !anon || !lovableKey || !mapsKey) return json({ error: 'Maps not configured' }, 503);
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await createClient(url, anon).auth.getUser(token);
  if (!user) return json({ error: 'Sign in required' }, 401);

  const { lat, lng, language } = await req.json().catch(() => ({}));
  if (typeof lat !== 'number' || typeof lng !== 'number' || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: 'Invalid coordinates' }, 400);
  const lang = ['en', 'am', 'om', 'ti'].includes(language) ? language : 'en';

  const r = await fetch(`${GATEWAY_URL}/maps/api/geocode/json?latlng=${lat},${lng}&language=${lang}`, {
    headers: { Authorization: `Bearer ${lovableKey}`, 'X-Connection-Api-Key': mapsKey },
  });
  if (!r.ok) {
    const body = await r.text();
    console.error(`Geocode failed [${r.status}]: ${body}`);
    return json({ error: 'Geocode failed', status: r.status, details: body }, r.status);
  }
  const j = await r.json();
  return json({ address: j?.results?.[0]?.formatted_address ?? null });
});
