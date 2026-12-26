import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {
  ChargingPod,
  Checkpoint,
  Driver,
  LegPlan,
  RouteGraph,
  Vehicle,
  VehicleStatus,
} from '../../types/fleet';

const HYDERABAD_CENTER: [number, number] = [17.415, 78.448];

const STATUS_COLORS: Record<VehicleStatus, { fill: string; ring: string; label: string }> = {
  ready: { fill: '#22c55e', ring: '#86efac', label: 'Ready' },
  charging: { fill: '#eab308', ring: '#fde047', label: 'Charging' },
  maintenance: { fill: '#ef4444', ring: '#fca5a5', label: 'Maintenance' },
  working: { fill: '#3b82f6', ring: '#93c5fd', label: 'Working' },
};

interface FleetMapProps {
  checkpoints: Checkpoint[];
  pods: ChargingPod[];
  vehicles: Vehicle[];
  drivers: Driver[];
  routeGraph: RouteGraph;
  activeLegs?: LegPlan[];
  showRoadGraph?: boolean;
  selectedVehicleId?: string | null;
  onSelectVehicle?: (vehicleId: string) => void;
}

export function FleetMap({
  checkpoints,
  pods,
  vehicles,
  drivers,
  routeGraph,
  activeLegs = [],
  showRoadGraph = true,
  selectedVehicleId = null,
  onSelectVehicle,
}: FleetMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    roads: L.LayerGroup;
    checkpoints: L.LayerGroup;
    pods: L.LayerGroup;
    activeRoute: L.LayerGroup;
    vehicles: L.LayerGroup;
  } | null>(null);

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: HYDERABAD_CENTER,
      zoom: 12,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      className: 'vaaru-minimal-tiles',
    }).addTo(map);

    layersRef.current = {
      roads: L.layerGroup().addTo(map),
      checkpoints: L.layerGroup().addTo(map),
      pods: L.layerGroup().addTo(map),
      activeRoute: L.layerGroup().addTo(map),
      vehicles: L.layerGroup().addTo(map),
    };
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Render static OSRM road network & checkpoints
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.roads.clearLayers();
    if (showRoadGraph) {
      for (const edge of routeGraph.edges) {
        L.polyline(edge.geometry, {
          color: '#a3a3a3',
          weight: 2,
          opacity: 0.55,
        }).addTo(layers.roads);
      }
    }

    layers.checkpoints.clearLayers();
    for (const cp of checkpoints) {
      L.circleMarker([cp.lat, cp.lng], {
        radius: 3.5,
        color: '#64748b',
        weight: 1,
        fillColor: '#94a3b8',
        fillOpacity: 0.75,
      })
        .bindTooltip(`${cp.id}: ${cp.name} (${cp.area})`, {
          direction: 'top',
          offset: [0, -4],
        })
        .addTo(layers.checkpoints);
    }
  }, [checkpoints, routeGraph, showRoadGraph]);

  // Render 4 charging pods
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.pods.clearLayers();
    for (const pod of pods) {
      const icon = L.divIcon({
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:8px;background:#0f172a;border:2px solid #facc15;display:flex;align-items:center;justify-content:center;color:#facc15;font-weight:700;font-size:13px;box-shadow:0 0 12px rgba(250,204,21,0.35);">⚡</div>`,
      });

      L.marker([pod.lat, pod.lng], { icon })
        .bindPopup(
          `<div style="min-width:160px">
            <div style="font-weight:600;color:#111111">${pod.name}</div>
            <div style="font-size:12px;color:#525252;margin-top:2px">${pod.id} · Node ${pod.checkpointId}</div>
            <div style="font-size:12px;color:#737373;margin-top:4px">${pod.powerKw} kW · ${pod.slots} slots</div>
          </div>`,
        )
        .addTo(layers.pods);
    }
  }, [pods]);

  // Render active route legs
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.activeRoute.clearLayers();
    for (const leg of activeLegs) {
      const color =
        leg.kind === 'to_pod'
          ? '#eab308'
          : leg.kind === 'to_pickup'
            ? '#38bdf8'
            : '#22c55e';
      L.polyline(leg.geometry, {
        color,
        weight: 4.5,
        opacity: 0.9,
        dashArray: leg.kind === 'to_pickup' ? '6 6' : undefined,
      })
        .bindTooltip(
          `${leg.fromId} → ${leg.toId} (${leg.distanceKm.toFixed(1)} km · ${(leg.startCharge * 100).toFixed(0)}% → ${(leg.endCharge * 100).toFixed(0)}%)`,
        )
        .addTo(layers.activeRoute);
    }
  }, [activeLegs]);

  // Render 10 vehicles
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.vehicles.clearLayers();
    const driverMap = new Map(drivers.map((d) => [d.id, d]));

    for (const v of vehicles) {
      const style = STATUS_COLORS[v.status];
      const isSelected = v.id === selectedVehicleId;
      const driver = v.assignedDriverId ? driverMap.get(v.assignedDriverId) : null;
      const pct = Math.round(v.charge * 100);

      const icon = L.divIcon({
        className: '',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        html: `<div style="width:34px;height:34px;border-radius:9999px;background:#0f172a;border:${isSelected ? '3px' : '2px'} solid ${style.fill};display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 ${isSelected ? '16px' : '8px'} ${style.fill}66;">
          <span style="font-size:9px;font-weight:700;color:#f8fafc;line-height:1">${v.id.replace('VF-', '')}</span>
          <span style="font-size:8px;font-weight:600;color:${style.ring};line-height:1">${pct}%</span>
        </div>`,
      });

      const marker = L.marker([v.lat, v.lng], { icon });
      marker.bindPopup(
        `<div style="min-width:185px">
          <div style="font-weight:600;color:#111111">${v.name}</div>
          <div style="font-size:12px;color:#16a34a;margin-top:2px">Status: ${style.label} · ${pct}% SoC</div>
          <div style="font-size:12px;color:#525252;margin-top:4px">${v.batteryKWh} kWh · SoH ${(v.soh * 100).toFixed(0)}% · Max ${v.maxCargoKg} kg</div>
          <div style="font-size:12px;color:#737373;margin-top:2px">Node: ${v.currentNodeId}${driver ? ` · ${driver.name} (${driver.level})` : ''}</div>
        </div>`,
      );
      if (onSelectVehicle) {
        marker.on('click', () => onSelectVehicle(v.id));
      }
      marker.addTo(layers.vehicles);
    }
  }, [vehicles, drivers, selectedVehicleId, onSelectVehicle]);

  return <div ref={containerRef} className="w-full h-full" />;
}
