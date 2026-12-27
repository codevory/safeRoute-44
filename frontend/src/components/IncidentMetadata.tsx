interface IncidentMetadataProps {
  locationName: string | null;
  startKm: number;
  endKm: number;
  reportedAt: string | null;
  createdAt: string;
}

function formatDateTime(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function IncidentMetadata({
  locationName,
  startKm,
  endKm,
  reportedAt,
  createdAt,
}: IncidentMetadataProps) {
  const reportedTime = reportedAt ? formatDateTime(reportedAt) : null;
  const savedTime = formatDateTime(createdAt);
  const location =
    locationName ||
    (startKm === endKm ? `KM ${startKm}` : `KM ${startKm}–${endKm}`);

  return (
    <p className="mt-2 text-xs text-muted">
      <span>Location: {location}</span>
      {" · "}
      <span>
        {reportedTime
          ? `Source reported ${reportedTime} IST`
          : "Source report time unavailable"}
      </span>
      {savedTime && <span> · Saved {savedTime} IST</span>}
    </p>
  );
}
