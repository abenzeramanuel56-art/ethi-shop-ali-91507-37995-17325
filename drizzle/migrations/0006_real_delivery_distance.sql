CREATE OR REPLACE FUNCTION public.queue_verified_order_for_drivers()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  v_seller_lat numeric; v_seller_lng numeric; v_seller_phone text; v_store_id uuid;
  v_distance_km numeric; v_driver_earning numeric;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status = 'payment_verified' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    IF NOT EXISTS (SELECT 1 FROM public.pending_driver_orders p WHERE p.order_id = NEW.id)
       AND NOT EXISTS (SELECT 1 FROM public.driver_orders d WHERE d.order_id = NEW.id)
       AND COALESCE(NEW.driver_assigned, false) = false THEN
      v_store_id := COALESCE(NEW.seller_id, NEW.reseller_id);
      IF v_store_id IS NOT NULL THEN
        SELECT s.latitude, s.longitude, s.contact_phone INTO v_seller_lat, v_seller_lng, v_seller_phone
        FROM public.seller_stores s WHERE s.id = v_store_id LIMIT 1;
      END IF;
      IF v_seller_lat IS NOT NULL AND v_seller_lng IS NOT NULL
         AND NEW.customer_latitude IS NOT NULL AND NEW.customer_longitude IS NOT NULL THEN
        v_distance_km := 2 * 6371 * asin(sqrt(
          power(sin(radians(NEW.customer_latitude - v_seller_lat) / 2), 2) +
          cos(radians(v_seller_lat)) * cos(radians(NEW.customer_latitude)) *
          power(sin(radians(NEW.customer_longitude - v_seller_lng) / 2), 2)));
        v_distance_km := GREATEST(v_distance_km * 1.3, 1);
        v_driver_earning := GREATEST(50, ROUND(v_distance_km * 25));
      ELSE
        v_driver_earning := GREATEST(50, COALESCE(NEW.delivery_fee_etb, 50));
        v_distance_km := v_driver_earning / 25.0;
      END IF;
      INSERT INTO public.pending_driver_orders (order_id, seller_id, seller_latitude, seller_longitude, seller_phone,
        customer_latitude, customer_longitude, customer_phone, shipping_address, city, distance_km, estimated_earning_etb, preferred_vehicle_type)
      VALUES (NEW.id, v_store_id, v_seller_lat, v_seller_lng, v_seller_phone, NEW.customer_latitude, NEW.customer_longitude,
        NEW.phone, NEW.shipping_address, NEW.city, ROUND(v_distance_km, 2), ROUND(v_driver_earning, 2), NEW.preferred_vehicle_type);
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;