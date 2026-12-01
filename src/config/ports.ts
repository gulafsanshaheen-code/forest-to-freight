export const PORTS: Record<string, { lat: number; lng: number; country: string }> = {
  Riga: { lat: 56.95, lng: 24.1, country: "Latvia" },
  Sundsvall: { lat: 62.39, lng: 17.31, country: "Sweden" },
  Kotka: { lat: 60.47, lng: 26.95, country: "Finland" },
  "Klaipėda": { lat: 55.71, lng: 21.13, country: "Lithuania" },
  Tilbury: { lat: 51.46, lng: 0.36, country: "United Kingdom" },
  Hull: { lat: 53.74, lng: -0.33, country: "United Kingdom" },
  Grangemouth: { lat: 56.03, lng: -3.7, country: "United Kingdom" },
  Bristol: { lat: 51.45, lng: -2.59, country: "United Kingdom" },
  Ipswich: { lat: 52.05, lng: 1.15, country: "United Kingdom" },
  Felixstowe: { lat: 51.96, lng: 1.35, country: "United Kingdom" },
  Southampton: { lat: 50.9, lng: -1.4, country: "United Kingdom" },
  Dublin: { lat: 53.35, lng: -6.26, country: "Ireland" },
  Rotterdam: { lat: 51.95, lng: 4.14, country: "Netherlands" },
  "Le Havre": { lat: 49.49, lng: 0.11, country: "France" },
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
