import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type Point = { id: string; name: string; latitude: number; longitude: number };
type VehiclePoint = { id: string; latitude: number; longitude: number; status: string };
type LatLng = [number, number];

export type FleetMapProps = {
  center?: LatLng;
  zoom?: number;
  checkpoints: Point[];
  pods: Point[];
  vehicles: VehiclePoint[];
  routes?: LatLng[][];
  height?: string;
};

// Leaflet sets colours as SVG attributes, which do not resolve CSS var(), so read the
// current theme values from the document. The map colours update on the next render.
function themeColor(variable: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim();
  return value || fallback;
}

export function FleetMap({
  center = [13.0, 80.25],
  zoom = 12,
  checkpoints,
  pods,
  vehicles,
  routes = [],
  height = "100%",
}: FleetMapProps) {
  const safe = themeColor("--safe", "#0f9f88");
  const risk = themeColor("--risk", "#b26a00");
  const muted = themeColor("--muted", "#4a6078");

  return (
    <div style={{ height, width: "100%" }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {routes.map((route, index) => (
          <Polyline
            key={`route-${index}`}
            positions={route}
            pathOptions={{ color: muted, weight: 3 }}
          />
        ))}

        {checkpoints.map((cp) => (
          <CircleMarker
            key={cp.id}
            center={[cp.latitude, cp.longitude]}
            radius={4}
            pathOptions={{ color: muted, fillColor: muted, fillOpacity: 0.8, weight: 1 }}
          >
            <Tooltip>{cp.name}</Tooltip>
          </CircleMarker>
        ))}

        {pods.map((pod) => (
          <CircleMarker
            key={pod.id}
            center={[pod.latitude, pod.longitude]}
            radius={9}
            pathOptions={{ color: safe, fillColor: safe, fillOpacity: 0.9, weight: 2 }}
          >
            <Tooltip>{`Pod: ${pod.name}`}</Tooltip>
          </CircleMarker>
        ))}

        {vehicles.map((vehicle) => {
          const colour = vehicle.status === "ready" ? safe : risk;
          return (
            <CircleMarker
              key={vehicle.id}
              center={[vehicle.latitude, vehicle.longitude]}
              radius={7}
              pathOptions={{ color: colour, fillColor: colour, fillOpacity: 0.9, weight: 2 }}
            >
              <Tooltip>{`${vehicle.id} (${vehicle.status})`}</Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}

