"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CircleMarker, Map as LeafletMap, TileLayer } from "leaflet";

type PointInfo = { latitude: number; longitude: number; elevation: number | null; status: "idle" | "loading" | "success" | "error" };

export default function MapExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<CircleMarker | null>(null);
  const streetRef = useRef<TileLayer | null>(null);
  const topoRef = useRef<TileLayer | null>(null);
  const [point, setPoint] = useState<PointInfo>({ latitude: 0, longitude: 0, elevation: null, status: "idle" });
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, { center: [20, 10], zoom: 2, minZoom: 2, maxZoom: 18, worldCopyJump: true, zoomControl: false });
      L.control.zoom({ position: "bottomright" }).addTo(map);
      topoRef.current = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 17, maxNativeZoom: 17, attribution: 'Map &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a>' });
      streetRef.current = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' });
      topoRef.current.addTo(map);
      map.on("click", async (event) => {
        const latitude = Number(event.latlng.lat.toFixed(5));
        const longitude = Number(event.latlng.lng.toFixed(5));
        markerRef.current?.remove();
        markerRef.current = L.circleMarker([latitude, longitude], { radius: 7, color: "#f7f3df", weight: 2, fillColor: "#f5d35d", fillOpacity: 1 }).addTo(map);
        setPoint({ latitude, longitude, elevation: null, status: "loading" });
        try {
          const response = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${latitude}&longitude=${longitude}`);
          if (!response.ok) throw new Error("Elevation request failed");
          const data: { elevation?: number[] } = await response.json();
          const elevation = data.elevation?.[0];
          if (typeof elevation !== "number") throw new Error("Elevation unavailable");
          setPoint({ latitude, longitude, elevation, status: "success" });
        } catch {
          setPoint({ latitude, longitude, elevation: null, status: "error" });
        }
      });
      mapRef.current = map;
      window.requestAnimationFrame(() => map.invalidateSize());
      window.setTimeout(() => map.invalidateSize(), 250);
      const resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(containerRef.current);
      map.once("unload", () => resizeObserver.disconnect());
    }
    initialize();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  function resetView() { mapRef.current?.setView([20, 10], 2); markerRef.current?.remove(); markerRef.current = null; setPoint({ latitude: 0, longitude: 0, elevation: null, status: "idle" }); }
  function toggleLayer(layer: "topo" | "street") { const map = mapRef.current; if (!map || !topoRef.current || !streetRef.current) return; if (layer === "topo") { streetRef.current.removeFrom(map); topoRef.current.addTo(map); } else { topoRef.current.removeFrom(map); streetRef.current.addTo(map); } }
  async function toggleFullscreen() { if (!containerRef.current) return; if (!document.fullscreenElement) { await containerRef.current.parentElement?.requestFullscreen(); setIsFullscreen(true); } else { await document.exitFullscreen(); setIsFullscreen(false); } window.setTimeout(() => mapRef.current?.invalidateSize(), 250); }

  return <main className="map-page"><header className="map-nav"><Link className="can-logo" href="/"><span>court</span>line</Link><span className="map-nav-title">WORLD MAP EXPLORER</span><Link className="map-back" href="/">BACK TO COURT <b>↙</b></Link></header><section className="map-shell"><div ref={containerRef} className="explorer-map" aria-label="Interactive world map" /><div className="map-tools"><button type="button" onClick={resetView}>RESET VIEW</button><button type="button" onClick={() => toggleLayer("topo")}>TOPOGRAPHIC</button><button type="button" onClick={() => toggleLayer("street")}>STREET MAP</button><button type="button" onClick={toggleFullscreen}>{isFullscreen ? "EXIT FULLSCREEN" : "FULLSCREEN"}</button></div><aside className="map-info" aria-live="polite"><span className="map-info-label">{point.status === "idle" ? "CLICK ANYWHERE ON THE MAP" : "SELECTED POINT"}</span>{point.status !== "idle" && <><strong>{point.latitude.toFixed(5)}°, {point.longitude.toFixed(5)}°</strong><small>{point.status === "loading" ? "Checking elevation…" : point.status === "error" ? "Elevation unavailable" : `${Math.round(point.elevation ?? 0).toLocaleString()} m elevation`}</small></>}</aside></section></main>;
}