import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { loadGoogleMaps } from "@/lib/googleMaps";

interface Location {
  latitude: number;
  longitude: number;
  label?: string;
  type?: "seller" | "customer" | "driver";
}

interface SimpleMapProps {
  locations: Location[];
  className?: string;
  height?: number;
}

const COLORS: Record<string, string> = {
  seller: "#3b82f6",
  customer: "#22c55e",
  driver: "#f97316",
  default: "#8b5cf6",
};

const isValidCoord = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && Math.abs(v) > 0.0001;

export function SimpleMap({ locations: rawLocations, className = "", height = 260 }: SimpleMapProps) {
  const locations = (rawLocations ?? []).filter(
    (l) => isValidCoord(l?.latitude) && isValidCoord(l?.longitude) && Math.abs(l.latitude) <= 90 && Math.abs(l.longitude) <= 180,
  );
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(locations.map((l) => [l.latitude, l.longitude, l.type, l.label]));

  useEffect(() => {
    if (!nodeRef.current || locations.length === 0) return;
    let cancelled = false;
    loadGoogleMaps().then((google) => {
      if (cancelled || !nodeRef.current) return;
      if (!mapRef.current) {
        mapRef.current = new google.maps.Map(nodeRef.current, {
          center: { lat: locations[0].latitude, lng: locations[0].longitude },
          zoom: 14,
          clickableIcons: false,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
          gestureHandling: "cooperative",
        });
      }
      const map = mapRef.current;
      overlaysRef.current.forEach((o) => o.setMap(null));
      overlaysRef.current = [];
      const bounds = new google.maps.LatLngBounds();
      locations.forEach((l) => {
        const position = { lat: l.latitude, lng: l.longitude };
        bounds.extend(position);
        overlaysRef.current.push(new google.maps.Marker({
          map, position, title: l.label ?? "Location",
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: COLORS[l.type ?? "default"] ?? COLORS.default, fillOpacity: 1, strokeColor: "#fff", strokeWeight: 2 },
        }));
      });
      if (locations.length >= 2) {
        overlaysRef.current.push(new google.maps.Polyline({
          map, path: locations.map((l) => ({ lat: l.latitude, lng: l.longitude })),
          strokeOpacity: 0, icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 0.9, strokeColor: "#8b5cf6", scale: 3 }, offset: "0", repeat: "14px" }],
        }));
        map.fitBounds(bounds, 40);
      } else {
        map.setCenter({ lat: locations[0].latitude, lng: locations[0].longitude });
        map.setZoom(15);
      }
    }).catch(() => !cancelled && setFailed(true));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const openDirections = () => {
    if (locations.length === 0) return;
    const seller = locations.find((l) => l.type === "seller") || locations[0];
    const customer = locations.find((l) => l.type === "customer") || locations[1] || locations[0];
    const url = `https://www.google.com/maps/dir/?api=1&origin=${seller.latitude},${seller.longitude}&destination=${customer.latitude},${customer.longitude}&travelmode=driving`;
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = url;
  };

  if (locations.length === 0) {
    return (
      <div className={`bg-muted rounded-lg p-8 text-center ${className}`}>
        <MapPin className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
        <p className="text-muted-foreground">Location not shared yet</p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-lg border border-border/60 bg-card ${className}`}>
      {failed ? (
        <div style={{ height }} className="flex w-full items-center justify-center bg-muted text-sm text-muted-foreground">Map unavailable — use the buttons below</div>
      ) : (
        <div ref={nodeRef} style={{ height }} className="w-full z-0" />
      )}

      <div className="space-y-1.5 p-3">
        {locations.map((loc, i) => (
          <div key={i} className="flex items-center justify-between rounded-md bg-background/60 px-3 py-2">
            <div className="flex items-center gap-3">
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: COLORS[loc.type ?? "default"] ?? COLORS.default }}
              />
              <div>
                <p className="text-sm font-medium">{loc.label || `Location ${i + 1}`}</p>
                <p className="text-xs text-muted-foreground">
                  {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                </p>
              </div>
            </div>
            <button
              onClick={() =>
                {
                  const url = `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
                  const win = window.open(url, "_blank", "noopener,noreferrer");
                  if (!win) window.location.href = url;
                }
              }
              className="rounded-md p-2 transition-colors hover:bg-muted"
              title="Open in Google Maps"
            >
              <Navigation className="h-4 w-4" />
            </button>
          </div>
        ))}

        <button
          onClick={() => {
            if (locations.length >= 2) return openDirections();
            const dest = locations[0];
            const url = `https://www.google.com/maps/dir/?api=1&destination=${dest.latitude},${dest.longitude}&travelmode=driving`;
            const win = window.open(url, "_blank", "noopener,noreferrer");
            if (!win) window.location.href = url;
          }}
          className="btn-3d mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-primary p-3 text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Navigation className="h-4 w-4" />
          Navigate with Google Maps
        </button>
      </div>
    </div>
  );
}
