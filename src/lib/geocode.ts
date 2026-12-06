import { supabase } from "@/integrations/supabase/client";

/** Coordinates → street address using Google (via backend). Returns null when unavailable. */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data, error } = await supabase.functions.invoke("maps-geocode", { body: { lat, lng } });
      if (!error && data?.address) return data.address as string;
    }
  } catch (e) { console.warn("Google geocode failed", e); }
  // Fallback for signed-out visitors or service errors
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18`, { headers: { "Accept-Language": "en" } });
    if (!r.ok) return null;
    return (await r.json())?.display_name || null;
  } catch { return null; }
}
