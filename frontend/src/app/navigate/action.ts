// lib/routeApi.ts (or inside your actions file without mutating globals)
export type StatusVariant = "OPEN" | "SLOW" | "ONE_WAY" | "CLOSED" | "UNKNOWN";

export interface RouteAlertItem {
  id: string | number;
  start_km: number;
  end_km: number;
  severity: "INFO" | "CAUTION" | "WARNING" | "CRITICAL";
  title: string;
  description: string;
  source_name: string | null;
  source_url: string | null;
  reported_at: string | null;
  created_at: string;
  location_name: string | null;
  waypoint_id: number | null;
  lat: number | null;
  lng: number | null;
  confidence_score: number | null;
}

export interface RouteStatusResponse {
  corridor: string;
  from: string;
  to: string;
  cache_hit: boolean;
  overall_status: StatusVariant;
  summary: string;
  advisory?: {
    weather_summary?: string;
    advisory_note?: string;
    helplines?: string[];
  } | null;
  confidence_score: number | null;
  fetched_at: string;
  snapshot_saved_at: string;
  expires_at: string;
  alerts: RouteAlertItem[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStatusVariant(value: unknown): value is StatusVariant {
  return (
    value === "OPEN" ||
    value === "SLOW" ||
    value === "ONE_WAY" ||
    value === "CLOSED" ||
    value === "UNKNOWN"
  );
}

function isNullableString(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function isNullableNumber(value: unknown): boolean {
  return value === null || typeof value === "number";
}

function isRouteAlertItem(value: unknown): value is RouteAlertItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    (typeof value.id === "string" || typeof value.id === "number") &&
    typeof value.start_km === "number" &&
    typeof value.end_km === "number" &&
    (value.severity === "INFO" ||
      value.severity === "CAUTION" ||
      value.severity === "WARNING" ||
      value.severity === "CRITICAL") &&
    typeof value.title === "string" &&
    typeof value.description === "string" &&
    isNullableString(value.source_name) &&
    isNullableString(value.source_url) &&
    isNullableString(value.reported_at) &&
    typeof value.created_at === "string" &&
    isNullableString(value.location_name) &&
    isNullableNumber(value.waypoint_id) &&
    isNullableNumber(value.lat) &&
    isNullableNumber(value.lng) &&
    isNullableNumber(value.confidence_score)
  );
}

function isValidAdvisory(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  if (!isRecord(value)) {
    return false;
  }

  return (
    (value.weather_summary === undefined ||
      typeof value.weather_summary === "string") &&
    (value.advisory_note === undefined ||
      typeof value.advisory_note === "string") &&
    (value.helplines === undefined ||
      (Array.isArray(value.helplines) &&
        value.helplines.every((helpline) => typeof helpline === "string")))
  );
}

function isRouteStatusResponse(value: unknown): value is RouteStatusResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.corridor === "string" &&
    typeof value.from === "string" &&
    typeof value.to === "string" &&
    typeof value.cache_hit === "boolean" &&
    isStatusVariant(value.overall_status) &&
    typeof value.summary === "string" &&
    isValidAdvisory(value.advisory) &&
    isNullableNumber(value.confidence_score) &&
    typeof value.fetched_at === "string" &&
    typeof value.snapshot_saved_at === "string" &&
    typeof value.expires_at === "string" &&
    Array.isArray(value.alerts) &&
    value.alerts.every(isRouteAlertItem)
  );
}

export function toStopSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

export async function fetchRouteStatus(
  fromName: string,
  toName: string,
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<{ data?: RouteStatusResponse; error?: string }> {
  const fromSlug = toStopSlug(fromName);
  const toSlug = toStopSlug(toName);

  if (!fromSlug || !toSlug) {
    return { error: "Please select both starting point and destination." };
  }
  if (fromSlug === toSlug) {
    return { error: "Can't select the same stop." };
  }

  try {
    const refreshQuery = forceRefresh ? "&refresh=true" : "";
    const res = await fetch(
      `/api/routes/route-status?from=${encodeURIComponent(fromSlug)}&to=${encodeURIComponent(toSlug)}${refreshQuery}`,
      { cache: "no-store", credentials: "same-origin", signal },
    );

    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      return {
        error:
          res.status === 401
            ? "Sign in to view live route status."
            : (errBody?.error ?? "Failed to get route status. Try again."),
      };
    }

    const payload: unknown = await res.json();
    if (!isRouteStatusResponse(payload)) {
      return {
        error:
          "The route-status API returned an unexpected response. Check the API_URL configuration.",
      };
    }

    const data = payload;
    data.snapshot_saved_at ??= data.fetched_at;
    return { data };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    return { error: "Network error while fetching route status." };
  }
}
