"use client";

import { useEffect, useRef, useState } from "react";
import type {
  Circle,
  CircleMarker,
  Map as LeafletMap,
  Marker,
  Polyline,
} from "leaflet";
import type { ElevationSample, LocationSample, MapStop } from "./types";

export type { ElevationSample, LocationSample, MapStop } from "./types";

type WorldMapProps = {
  stops: MapStop[];
  activeId?: string | null;
  onSelect?: (id: string) => void;
  onElevation?: (sample: ElevationSample) => void;
  onLocation?: (sample: LocationSample) => void;
  enableGps?: boolean;
  center?: [number, number];
  zoom?: number;
  ariaLabel?: string;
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

function getGpsErrorMessage(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) {
    return "Izin lokasi ditolak. Aktifkan izin lokasi di browser lalu coba lagi.";
  }

  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Lokasi perangkat tidak tersedia. Pastikan GPS aktif lalu coba lagi.";
  }

  return "Permintaan lokasi melewati batas waktu. Coba lagi.";
}

const defaultCenter: [number, number] = [20, 10];

export default function WorldMap({
  stops,
  activeId = null,
  onSelect,
  onElevation,
  onLocation,
  enableGps = false,
  center = defaultCenter,
  zoom = 2,
  ariaLabel = "Interactive world map",
}: WorldMapProps) {
  const [mapReady, setMapReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const routeRef = useRef<Polyline | null>(null);
  const selectedPointRef = useRef<CircleMarker | null>(null);
  const userLocationMarkerRef = useRef<CircleMarker | null>(null);
  const accuracyCircleRef = useRef<Circle | null>(null);
  const onSelectRef = useRef(onSelect);
  const onElevationRef = useRef(onElevation);
  const onLocationRef = useRef(onLocation);
  const elevationRequestRef = useRef(0);
  const elevationAbortRef = useRef<AbortController | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    onElevationRef.current = onElevation;
  }, [onElevation]);

  useEffect(() => {
    onLocationRef.current = onLocation;
  }, [onLocation]);

  useEffect(() => {
    let cancelled = false;

    async function createMap() {
      const L = await import("leaflet");

      if (cancelled || !containerRef.current || mapRef.current) {
        return;
      }

      const map = L.map(containerRef.current, {
        center,
        zoom,
        minZoom: 2,
        maxZoom: 18,
        worldCopyJump: true,
        zoomControl: true,
      });

      const topographicLayer = L.tileLayer(
        "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 17,
          maxNativeZoom: 17,
          attribution:
            'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
        },
      );
      const streetLayer = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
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

        selectedPointRef.current?.remove();
        selectedPointRef.current = L.circleMarker([latitude, longitude], {
          radius: 8,
          color: "#fff7ed",
          weight: 2,
          fillColor: "#ed8c52",
          fillOpacity: 1,
        }).addTo(map);

        const elevationCallback = onElevationRef.current;
        if (!elevationCallback) {
          return;
        }

        elevationAbortRef.current = controller;
        elevationCallback({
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

          if (typeof elevation !== "number" || !Number.isFinite(elevation)) {
            throw new Error("Elevation is unavailable for this point");
          }

          if (requestId === elevationRequestRef.current) {
            elevationCallback({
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
            elevationCallback({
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
      mapRef.current?.remove();
      mapRef.current = null;
      userLocationMarkerRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, [center, zoom]);

  async function locateUser() {
    const map = mapRef.current;

    if (!map || !navigator.geolocation) {
      setGpsStatus("error");
      setGpsError("Browser ini tidak mendukung geolocation.");
      return;
    }

    const L = await import("leaflet");
    setGpsStatus("loading");
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const coordinates: [number, number] = [latitude, longitude];

        userLocationMarkerRef.current?.remove();
        accuracyCircleRef.current?.remove();
        userLocationMarkerRef.current = L.circleMarker(coordinates, {
          radius: 8,
          color: "#ffffff",
          weight: 3,
          fillColor: "#3ca7ff",
          fillOpacity: 1,
        }).addTo(map);
        accuracyCircleRef.current = L.circle(coordinates, {
          radius: Math.max(accuracy, 10),
          color: "#3ca7ff",
          weight: 1,
          fillColor: "#3ca7ff",
          fillOpacity: 0.16,
        }).addTo(map);

        onLocationRef.current?.({ latitude, longitude, accuracy });
        setGpsStatus("idle");
        setGpsError(null);
        map.flyTo(coordinates, Math.max(map.getZoom(), 14), {
          duration: 0.8,
        });
      },
      (error) => {
        setGpsStatus("error");
        setGpsError(getGpsErrorMessage(error));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      },
    );
  }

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

      stops.forEach((stop, index) => {
        const selected = stop.id === activeId;
        const marker = L.marker([stop.latitude, stop.longitude], {
          icon: L.divIcon({
            className: "reuse-route-marker-wrapper",
            html: `<span class="reuse-route-marker ${stop.visited ? "is-visited" : ""} ${selected ? "is-selected" : ""}"><span>${index + 1}</span></span>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15],
          }),
          title: `${stop.city}, ${stop.country}`,
        }).addTo(map);

        marker.bindTooltip(createStopTooltip(stop), {
          direction: "top",
          offset: [0, -12],
        });

        if (onSelectRef.current) {
          marker.on("click", () => onSelectRef.current?.(stop.id));
        }

        markersRef.current[stop.id] = marker;
      });

      if (stops.length > 1) {
        routeRef.current = L.polyline(
          stops.map(
            ({ latitude, longitude }) => [latitude, longitude] as [number, number],
          ),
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
  }, [activeId, mapReady, onSelect, stops]);

  return (
    <div className="reuse-world-map-shell">
      <div
        ref={containerRef}
        className="reuse-world-map"
        aria-label={ariaLabel}
      />
      {enableGps && (
        <>
          <button
            className="reuse-world-map__gps-button"
            type="button"
            onClick={locateUser}
            disabled={gpsStatus === "loading"}
          >
            {gpsStatus === "loading" ? "LOCATING…" : "MY LOCATION"}
          </button>
          {gpsError && (
            <p className="reuse-world-map__gps-error" role="alert">
              {gpsError}
            </p>
          )}
        </>
      )}
    </div>
  );
}