declare global {
  interface Window { google?: any; __abeniMapsReady?: () => void }
}

let loader: Promise<any> | null = null;

/** Loads the Google Maps JavaScript API once (async, with callback). */
export function loadGoogleMaps(): Promise<any> {
  if (window.google?.maps?.Map) return Promise.resolve(window.google);
  if (loader) return loader;
  const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
  const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
  if (!key) return Promise.reject(new Error("Google Maps key missing"));
  loader = new Promise((resolve, reject) => {
    window.__abeniMapsReady = () => resolve(window.google);
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__abeniMapsReady&region=ET&channel=${channel ?? ""}`;
    s.async = true;
    s.onerror = () => { loader = null; reject(new Error("Google Maps failed to load")); };
    document.head.appendChild(s);
  });
  return loader;
}
