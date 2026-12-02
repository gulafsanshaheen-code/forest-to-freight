export const PORTS: Record<string, { lat: number; lng: number; country: string }> = {
  Hamburg: { lat: 53.54, lng: 9.98, country: "Germany" },
  "San Antonio": { lat: -33.59, lng: -71.61, country: "Chile" },
  Coronel: { lat: -37.03, lng: -73.15, country: "Chile" },
  "San Vicente": { lat: -36.73, lng: -73.12, country: "Chile" },
  Valparaiso: { lat: -33.04, lng: -71.63, country: "Chile" },
};

export const SHIPMENT_FLOW = ["booked", "at_sea", "customs", "delivered"] as const;
export type ShipmentStatus = (typeof SHIPMENT_FLOW)[number];
export const STATUS_LABEL: Record<string, string> = { booked: "Booked", at_sea: "At sea", customs: "In customs", delivered: "Delivered" };

/** Next status in the voyage, with the progress it implies. Delivered stays delivered. */
export function nextShipmentStep(status: string, progress: number) {
  const i = SHIPMENT_FLOW.indexOf(status as ShipmentStatus);
  const next = SHIPMENT_FLOW[Math.min(i + 1, SHIPMENT_FLOW.length - 1)] ?? "booked";
  const minProgress: Record<ShipmentStatus, number> = { booked: 0, at_sea: 10, customs: 90, delivered: 100 };
  return { status: next, progress: Math.max(progress, minProgress[next]) };
}
