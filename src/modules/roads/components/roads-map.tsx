"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMapInstance } from "leaflet";

import { formatObservationAge } from "../utils/road-display";
import { getTrafficFreshnessPresentation } from "../utils/traffic-freshness";
import type { TrafficReportFreshnessStatus } from "@/types/database";

export type RoadMapPoint = {
  id: string;
  roadCode: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
  condition?: string;
  latestReportAt?: string | null;
  isDemo?: boolean;
  freshnessStatus: TrafficReportFreshnessStatus;
  latestReportFreshness: TrafficReportFreshnessStatus;
  evaluatedAt: string;
};

const mapAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>';

function conditionColor(condition?: string, isActive = true) {
  if (!isActive) return "#64748b";

  switch (condition) {
    case "free_flowing":
      return "#047857";
    case "moderate":
      return "#b45309";
    case "heavy":
      return "#c2410c";
    case "blocked":
      return "#b91c1c";
    default:
      return "#475569";
  }
}

function markerPopupContent(point: RoadMapPoint): HTMLElement {
  const content = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = `${point.roadCode} · ${point.name}`;
  const area = document.createElement("p");
  area.textContent = point.area;
  const condition = document.createElement("p");
  const label = point.condition
    ? point.condition.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Unknown";
  condition.textContent = `Condition: ${label}`;
  const freshness = document.createElement("p");
  const status = point.freshnessStatus;
  freshness.textContent = `Freshness: ${getTrafficFreshnessPresentation(status).label}`;
  if (status === "unknown" && point.latestReportFreshness === "expired") {
    freshness.textContent += " · latest observation expired";
  }
  const source = point.latestReportAt
    ? (point.isDemo ? "Demo observation" : "Officer-submitted observation")
    : "No observation recorded";
  const sourceLine = document.createElement("p");
  sourceLine.textContent = point.latestReportAt
    ? source + " · " + formatObservationAge(point.latestReportAt, new Date(point.evaluatedAt))
    : source;

  content.append(title, area, condition, freshness, sourceLine);
  return content;
}

export function RoadsMap({
  points,
  emptyTitle = "No saved road locations",
  emptyDescription = "Add a road with coordinates verified for that location. No demonstration locations are preloaded.",
}: {
  points: readonly RoadMapPoint[];
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMapInstance | null>(null);
  const [mapError, setMapError] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (points.length === 0 || !containerRef.current) {
      setMapError(false);
      setMapLoading(false);
      return;
    }

    setMapError(false);
    setMapLoading(true);

    void import("leaflet")
      .then((leaflet) => {
        if (cancelled || !containerRef.current) return;

        const map = leaflet.map(containerRef.current, {
          scrollWheelZoom: false,
          attributionControl: true,
        });
        mapRef.current = map;
        const tileLayer = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: mapAttribution,
        });
        tileLayer.on("load", () => {
          if (!cancelled) setMapLoading(false);
        });
        tileLayer.on("tileerror", () => {
          if (!cancelled) {
            setMapLoading(false);
            setMapError(true);
          }
        });
        tileLayer.addTo(map);

        points.forEach((point) => {
          leaflet.circleMarker(leaflet.latLng(point.latitude, point.longitude), {
            radius: 9,
            color: "#ffffff",
            weight: 2,
            fillColor: conditionColor(point.condition, point.isActive),
            fillOpacity: 0.95,
          })
            .bindPopup(markerPopupContent(point))
            .addTo(map);
        });

        if (points.length === 1) {
          map.setView([points[0].latitude, points[0].longitude], 14);
        } else {
          const bounds = leaflet.latLngBounds(
            points.map((point) => leaflet.latLng(point.latitude, point.longitude)),
          );
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMapLoading(false);
          setMapError(true);
        }
      });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [points]);

  if (points.length === 0) {
    return (
      <div className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center">
        <div>
          <p className="font-semibold text-slate-800">{emptyTitle}</p>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">{emptyDescription}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {mapError ? (
        <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          Map tiles are unavailable. The saved road list remains available below.
        </p>
      ) : null}
      <div className="relative">
        <div
          aria-label="Map of saved road locations"
          className="road-map-canvas h-[26rem] w-full rounded-2xl border border-slate-200 bg-slate-100"
          ref={containerRef}
          role="region"
        />
        {mapLoading && !mapError ? (
          <p className="absolute inset-x-4 top-4 rounded-lg bg-white/95 px-3 py-2 text-sm text-slate-700 shadow" role="status">
            Loading map tiles…
          </p>
        ) : null}
      </div>
    </div>
  );
}
