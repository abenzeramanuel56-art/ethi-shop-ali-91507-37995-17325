// @ts-nocheck -- run with: bun test
import { expect, test } from "bun:test";
import { deliveryFee, routeKm, driverPayout } from "./pricing";

test("delivery is 25 ETB per km", () => { expect(deliveryFee(10)).toBe(250); });
test("delivery has a 50 ETB minimum", () => { expect(deliveryFee(1)).toBe(50); });
test("route distance is at least 1 km", () => { expect(routeKm(9.01, 38.75, 9.01, 38.75)).toBe(1); });
test("driver gets 25 ETB per km", () => { expect(driverPayout(8)).toBe(200); });
