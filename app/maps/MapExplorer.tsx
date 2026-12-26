"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type {
  Circle,
  CircleMarker,
  Map as LeafletMap,
  TileLayer,
} from "leaflet";

type PointStatus = "idle" | "loading" | "success" | "error";

type PointInfo = {
  latitude: number;
  longitude: number;
  elevation: number | null;
  status: PointStatus;
};

type LocationStatus = "idle" | "loading" | "success" | "error";

type LocationInfo = {
  status: LocationStatus;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  error: string | null;
};

const initialPoint: PointInfo = {
  latitude: 0,
  longitude: 0,
  elevation: null,
  status: "idle",
};

const initialLocation: LocationInfo = {
  status: "idle",
  latitude: null,
  longitude: null,
  accuracy: null,
  error: null,
};

function getLocationErrorMessage(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) {
    return "Izin lokasi ditolak. Aktifkan izin lokasi di browser lalu coba lagi.";
  }

  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Lokasi perangkat tidak tersedia. Pastikan GPS aktif lalu coba lagi.";
  }

  return "Permintaan lokasi melewati batas waktu. Coba lagi.";
}

export default function MapExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<CircleMarker | null>(null);
  const userLocationMarkerRef = useRef<CircleMarker | null>(null);
  const accuracyCircleRef = useRef<Circle | null>(null);
  const streetRef = useRef<TileLayer | null>(null);
  const topoRef = useRef<TileLayer | null>(null);
  const elevationAbortRef = useRef<AbortController | null>(null);
  const [point, setPoint] = useState<PointInfo>(initialPoint);
  const [location, setLocation] = useState<LocationInfo>(initialLocation);
  const [mapReady, setMapReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const L = await import("leaflet");

        if (cancelled || !containerRef.current || mapRef.current) {
          return;
        }

        const map = L.map(containerRef.current, {
          center: [20, 10],
          zoom: 2,
          minZoom: 2,
          maxZoom: 18,
          worldCopyJump: true,
          zoomControl: false,
        });

        L.control.zoom({ position: "bottomright" }).addTo(map);

        topoRef.current = L.tileLayer(
          "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 17,
            maxNativeZoom: 17,
            attribution:
              'Map &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
          },
        );
        streetRef.current = L.tileLayer(
          "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          },
        );

        topoRef.current.addTo(map);
        map.on("click", async (event) => {
          const latitude = Number(event.latlng.lat.toFixed(5));
          const longitude = Number(event.latlng.lng.toFixed(5));

          markerRef.current?.remove();
          markerRef.current = L.circleMarker([latitude, longitude], {
            radius: 7,
            color: "#f7f3df",
            weight: 2,
            fillColor: "#f5d35d",
            fillOpacity: 1,
          }).addTo(map);
          setPoint({ latitude, longitude, elevation: null, status: "loading" });

          elevationAbortRef.current?.abort();
          const controller = new AbortController();
          elevationAbortRef.current = controller;

          try {
            const response = await fetch(
              `https://api.open-meteo.com/v1/elevation?latitude=${latitude}&longitude=${longitude}`,
              { signal: controller.signal },
            );

            if (!response.ok) {
              throw new Error("Elevation request failed");
            }

            const data: { elevation?: number[] } = await response.json();
            const elevation = data.elevation?.[0];

            if (typeof elevation !== "number" || !Number.isFinite(elevation)) {
              throw new Error("Elevation unavailable");
            }

            if (!controller.signal.aborted && !cancelled) {
              setPoint({ latitude, longitude, elevation, status: "success" });
            }
          } catch (error) {
            if (
              controller.signal.aborted ||
              cancelled ||
              (error instanceof DOMException && error.name === "AbortError")
            ) {
              return;
            }

            setPoint({
              latitude,
              longitude,
              elevation: null,
              status: "error",
            });
          }
        });

        mapRef.current = map;
        setMapReady(true);
        setMapError(null);
        window.requestAnimationFrame(() => map.invalidateSize());
        window.setTimeout(() => map.invalidateSize(), 250);

        const resizeObserver = new ResizeObserver(() => map.invalidateSize());
        resizeObserver.observe(containerRef.current);
        map.once("unload", () => resizeObserver.disconnect());
      } catch {
        if (!cancelled) {
          setMapError("Peta gagal dimuat. Periksa koneksi lalu muat ulang halaman.");
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
      elevationAbortRef.current?.abort();
      mapRef.current?.remove();
      mapRef.current = null;
      userLocationMarkerRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, []);

  function resetView() {
    elevationAbortRef.current?.abort();
    mapRef.current?.setView([20, 10], 2);
    markerRef.current?.remove();
    markerRef.current = null;
    userLocationMarkerRef.current?.remove();
    userLocationMarkerRef.current = null;
    accuracyCircleRef.current?.remove();
    accuracyCircleRef.current = null;
    setPoint(initialPoint);
    setLocation(initialLocation);
    setMapError(null);
  }

  function toggleLayer(layer: "topo" | "street") {
    const map = mapRef.current;

    if (!map || !topoRef.current || !streetRef.current) {
      return;
    }

    if (layer === "topo") {
      streetRef.current.removeFrom(map);
      topoRef.current.addTo(map);
      return;
    }

    topoRef.current.removeFrom(map);
    streetRef.current.addTo(map);
  }

  async function locateUser() {
    if (!mapRef.current) {
      return;
    }

    if (!navigator.geolocation) {
      setLocation({
        ...initialLocation,
        status: "error",
        error: "Browser ini tidak mendukung geolocation.",
      });
      return;
    }

    const L = await import("leaflet");
    setLocation((current) => ({ ...current, status: "loading", error: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const map = mapRef.current;
        if (!map) {
          return;
        }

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

        setLocation({
          status: "success",
          latitude,
          longitude,
          accuracy,
          error: null,
        });
        map.flyTo(coordinates, Math.max(map.getZoom(), 14), {
          duration: 0.8,
        });
      },
      (error) => {
        setLocation({
          ...initialLocation,
          status: "error",
          error: getLocationErrorMessage(error),
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      },
    );
  }

  async function toggleFullscreen() {
    if (!containerRef.current) {
      return;
    }

    try {
      if (!document.fullscreenElement) {
        const fullscreenTarget = containerRef.current.parentElement;
        if (!fullscreenTarget) {
          throw new Error("Fullscreen target is unavailable");
        }

        await fullscreenTarget.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setMapError("Mode fullscreen tidak tersedia di browser ini.");
    }

    window.setTimeout(() => mapRef.current?.invalidateSize(), 250);
  }

  const pointLabel =
    location.status === "success"
      ? "YOUR LOCATION"
      : point.status === "idle"
        ? "CLICK ANYWHERE ON THE MAP"
        : "SELECTED POINT";
  const pointMessage =
    point.status === "loading"
      ? "Memeriksa ketinggian…"
      : point.status === "error"
        ? "Data ketinggian tidak tersedia"
        : `Ketinggian ${Math.round(point.elevation ?? 0).toLocaleString()} m`;

  return (
    <main className="map-page">
      <header className="map-nav">
        <Link className="can-logo" href="/">
          <span>court</span>line
        </Link>
        <span className="map-nav-title">WORLD MAP EXPLORER</span>
        <Link className="map-back" href="/">
          BACK TO COURT <b>↙</b>
        </Link>
      </header>

      <section className="map-shell">
        <div
          ref={containerRef}
          className="explorer-map"
          aria-label="Interactive world map"
        />

        <div className="map-tools">
          <button type="button" onClick={resetView}>
            RESET VIEW
          </button>
          <button
            type="button"
            onClick={locateUser}
            disabled={!mapReady || location.status === "loading"}
          >
            {location.status === "loading" ? "LOCATING…" : "MY LOCATION"}
          </button>
          <button type="button" onClick={() => toggleLayer("topo")}>
            TOPOGRAPHIC
          </button>
          <button type="button" onClick={() => toggleLayer("street")}>
            STREET MAP
          </button>
          <button type="button" onClick={toggleFullscreen}>
            {isFullscreen ? "EXIT FULLSCREEN" : "FULLSCREEN"}
          </button>
        </div>

        <aside className="map-info" aria-live="polite">
          <span className="map-info-label">{pointLabel}</span>
          {mapError && (
            <small className="map-location-error" role="alert">
              {mapError}
            </small>
          )}
          {location.status === "loading" && <small>Mencari lokasi Anda…</small>}
          {location.status === "error" && (
            <small className="map-location-error">{location.error}</small>
          )}
          {location.status === "success" && location.accuracy !== null && (
            <small className="map-location-success">
              GPS {location.latitude?.toFixed(5)}°, {location.longitude?.toFixed(5)}° · ±
              {Math.round(location.accuracy)} m
            </small>
          )}
          <small className="map-privacy-note">
            Lokasi GPS hanya digunakan di perangkat ini dan tidak disimpan oleh
            aplikasi. Titik yang dipilih pada peta dapat dikirim ke Open-Meteo
            untuk data elevasi.
          </small>
          {point.status !== "idle" && (
            <>
              <strong>
                {point.latitude.toFixed(5)}°, {point.longitude.toFixed(5)}°
              </strong>
              <small>{pointMessage}</small>
            </>
          )}
        </aside>
      </section>
    </main>
  );
}