"use client";

import { useEffect, useRef, useState } from "react";
import type {
  CircleMarker,
  Map as LeafletMap,
  Marker,
  Polyline,
} from "leaflet";

export type MapStop = {
  id: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  visited: boolean;
};

type WorldMapProps = {
  stops: MapStop[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onElevation: (sample: ElevationSample) => void;
};

function createStopTooltip(stop: MapStop) {
  const tooltip = document.createElement("div");
  const city = document.createElement("strong");
  const country = document.createElement("span");

  city.textContent = stop.city;
  country.textContent = stop.country;
  tooltip.append(city, document.createElement("br"), country);

  return tooltip;
}

export type ElevationSample = {
  latitude: number;
  longitude: number;
  elevation: number | null;
  status: "loading" | "success" | "error";
};

export default function WorldMap({
  stops,
  activeId,
  onSelect,
  onElevation,
}: WorldMapProps) {
  const [mapReady, setMapReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const routeRef = useRef<Polyline | null>(null);
  const selectedPointRef = useRef<CircleMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  const onElevationRef = useRef(onElevation);
  const elevationRequestRef = useRef(0);
  const elevationAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    onElevationRef.current = onElevation;
  }, [onElevation]);

  useEffect(() => {
    let cancelled = false;

    async function createMap() {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) {
        return;
      }

      const map = L.map(containerRef.current, {
        center: [22, 112],
        zoom: 4,
        minZoom: 2,
        maxZoom: 17,
        worldCopyJump: true,
        zoomControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);
      const topographicLayer = L.tileLayer(
        "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        {
          attribution:
            'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
          maxZoom: 17,
          maxNativeZoom: 17,
        },
      );
      const streetLayer = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        },
      );
      topographicLayer.addTo(map);
      L.control
        .layers(
          {
            "Topographic relief": topographicLayer,
            "Street map": streetLayer,
          },
          undefined,
          { position: "topright", collapsed: false },
        )
        .addTo(map);

      map.on("click", async (event) => {
        const latitude = Number(event.latlng.lat.toFixed(5));
        const longitude = Number(event.latlng.lng.toFixed(5));
        const requestId = ++elevationRequestRef.current;
        elevationAbortRef.current?.abort();
        const controller = new AbortController();
        elevationAbortRef.current = controller;
        selectedPointRef.current?.remove();
        selectedPointRef.current = L.circleMarker([latitude, longitude], {
          radius: 8,
          color: "#fff7ed",
          weight: 2,
          fillColor: "#ed8c52",
          fillOpacity: 1,
        }).addTo(map);
        onElevationRef.current({
          latitude,
          longitude,
          elevation: null,
          status: "loading",
        });

        try {
          const query = new URLSearchParams({
            latitude: String(latitude),
            longitude: String(longitude),
          });
          const response = await fetch(
            `https://api.open-meteo.com/v1/elevation?${query.toString()}`,
            { signal: controller.signal },
          );
          if (!response.ok) {
            throw new Error("Elevation service unavailable");
          }

          const data: { elevation?: number[] } = await response.json();
          const elevation = data.elevation?.[0];
          if (
            typeof elevation !== "number" ||
            !Number.isFinite(elevation)
          ) {
            throw new Error("Elevation is unavailable for this point");
          }

          if (requestId === elevationRequestRef.current) {
            onElevationRef.current({
              latitude,
              longitude,
              elevation,
              status: "success",
            });
          }
        } catch (error) {
          if (
            controller.signal.aborted ||
            (error instanceof DOMException && error.name === "AbortError")
          ) {
            return;
          }

          if (requestId === elevationRequestRef.current) {
            onElevationRef.current({
              latitude,
              longitude,
              elevation: null,
              status: "error",
            });
          }
        }
      });

      mapRef.current = map;
      setMapReady(true);
      window.setTimeout(() => map.invalidateSize(), 0);
    }

    createMap();
    return () => {
      cancelled = true;
      elevationAbortRef.current?.abort();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function updateMap() {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current) {
        return;
      }

      const map = mapRef.current;

      Object.values(markersRef.current).forEach((marker) => marker.remove());
      markersRef.current = {};
      routeRef.current?.remove();

      const sortedStops = [...stops];
      sortedStops.forEach((stop, index) => {
        const selected = stop.id === activeId;
        const marker = L.marker([stop.latitude, stop.longitude], {
          icon: L.divIcon({
            className: "leaflet-route-marker-wrapper",
            html: `<span class="leaflet-route-marker ${stop.visited ? "is-visited" : ""} ${selected ? "is-selected" : ""}"><span>${index + 1}</span></span>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15],
          }),
          title: `${stop.city}, ${stop.country}`,
        }).addTo(map);

        marker.bindTooltip(createStopTooltip(stop), {
          direction: "top",
          offset: [0, -12],
        });
        marker.on("click", () => onSelectRef.current(stop.id));
        markersRef.current[stop.id] = marker;
      });

      if (sortedStops.length > 1) {
        routeRef.current = L.polyline(
          sortedStops.map((stop) => [stop.latitude, stop.longitude]),
          {
            color: "#ffc291",
            weight: 3,
            opacity: 0.85,
            dashArray: "8 9",
          },
        ).addTo(map);
      }
    }

    updateMap();
    return () => {
      cancelled = true;
    };
  }, [stops, activeId, mapReady]);

  return (
    <div
      ref={containerRef}
      className="leaflet-map"
      aria-label="Interactive world map"
    />
  );
}