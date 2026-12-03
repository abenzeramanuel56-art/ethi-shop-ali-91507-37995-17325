# Seller orders, driver pricing, live location, store links

## 1. Sellers see zero orders (bug)
The seller "My Orders" page asks the database for driver columns that don't exist (`current_driver_latitude`, `current_driver_longitude`, `last_location_update_at`). The whole request fails, so the list shows "No orders yet" even though 56 orders are linked to stores.
- Use the real columns (`current_latitude`, `current_longitude`, `location_updated_at`).
- Show an error message instead of an empty list if loading fails.
- Check the dashboard order counter uses the same working query.

## 2. Real delivery price
Checkout currently shows the 50 ETB minimum until a route is known.
- Work out the real distance between the seller's store location and the customer's location (straight-line distance, plus a road factor).
- Price = 25 ETB per km (minimum 50 ETB), based on the vehicle chosen. Show it at checkout before payment and save it on the order.
- Driver earnings and the pending-delivery offer use the same distance, so customer price and driver pay always match.
- Small test for the price rule (for example 10 km = 250 ETB, 1 km = 50 ETB minimum).

## 3. GPS only, no typed location
- Remove the latitude/longitude boxes and the "pick a city" fallback from the location picker (checkout, seller store setup, driver).
- Orders can't be placed until "Share my current location" succeeds. Clear step-by-step help shows if the phone blocks location.

## 4. "Share current location" fails on your own domain
The page has a strict permission rule in `index.html` (`geolocation=(self)`) that some browsers and the Android app wrapper treat badly. Remove it, use a high-accuracy request with a longer timeout and a retry, and show the real reason when it fails (blocked, timed out, not secure). Then test on abeniexpress.online.

## 5. Store links like storename.abeniexpress.online
- When a store is created, its link becomes `https://<store-slug>.abeniexpress.online`. The store page, share buttons and seller dashboard show this link.
- The app reads the subdomain when it opens and shows that store's page (old `/store/<slug>` links keep working).
- Limitation: this needs a "wildcard" domain entry (`*.abeniexpress.online`) at your domain provider pointing to the site. If Lovable hosting won't accept a wildcard, each store's subdomain would have to be added by hand, and until then the link falls back to `abeniexpress.online/store/<slug>`. I'll check this and tell you.

## Technical notes
- Files: `src/pages/seller/Orders.tsx`, `src/pages/seller/Dashboard.tsx`, `src/components/LocationPicker.tsx`, `src/pages/Cart.tsx`, `src/lib/pricing.ts` (+ test), `index.html`, `src/App.tsx` (subdomain → store), `src/pages/Store.tsx`, `src/pages/seller/Setup.tsx`.
- Store slugs limited to lowercase letters, numbers and hyphens; reserved names (www, admin, api, app) blocked.
