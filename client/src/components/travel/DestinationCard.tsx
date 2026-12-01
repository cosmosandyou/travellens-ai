import {
  Bookmark,
  Check,
  ChevronRight,
  Clock3,
  Info,
  Leaf,
  Waves,
  Landmark,
  MapPin,
  Plus,
  ShieldCheck,
  Sun,
  Umbrella,
} from "lucide-react";
import { useTravel } from "@/features/travel/TravelContext";
import {
  formatDate,
  isClosed,
  money,
  scoreDestination,
} from "@/features/travel/engine";
import type { Destination } from "@/features/travel/types";
import { CategoryBadge, DestinationImage, ScoreRing } from "./Common";
export default function DestinationCard({
  destination: d,
  onInspect,
}: {
  destination: Destination;
  onInspect: (d: Destination) => void;
}) {
  const {
    preferences,
    weather,
    addDestination,
    savedIds,
    toggleDestination,
    trip,
  } = useTravel();
  const result = scoreDestination(d, preferences, weather);
  const added = trip?.days.some(day =>
    day.activities.some(a => a.destinationId === d.id)
  );
  return (
    <article className="destination-card">
      <div className="card-photo">
        <button
          className="photo-inspect"
          onClick={() => onInspect(d)}
          aria-label={`See details for ${d.name}`}
        >
          {d.image ? (
            <DestinationImage destination={d} />
          ) : (
            <div
              className={`photo-placeholder editorial ${d.interests.includes("beaches") || /Coast|Cliff|Howth/.test(d.name) ? "coastal" : d.environment === "indoor" ? "heritage" : "garden"}`}
            >
              <span className="editorial-lines" aria-hidden="true" />
              {d.interests.includes("beaches") ||
              /Coast|Cliff|Howth/.test(d.name) ? (
                <Waves size={38} />
              ) : d.environment === "indoor" ? (
                <Landmark size={38} />
              ) : (
                <Leaf size={38} />
              )}
              <strong>{d.area}</strong>
              <span>ILLUSTRATION · PHOTO NOT SUPPLIED</span>
            </div>
          )}
        </button>
        <div className="photo-badge">
          <CategoryBadge category={result.category} />
        </div>
        <button
          className={`save-place ${savedIds.includes(d.id) ? "saved" : ""}`}
          onClick={() => toggleDestination(d.id)}
          aria-label={`${savedIds.includes(d.id) ? "Unsave" : "Save"} ${d.name}`}
          aria-pressed={savedIds.includes(d.id)}
        >
          <Bookmark
            size={17}
            fill={savedIds.includes(d.id) ? "currentColor" : "none"}
          />
        </button>
        {d.imageNote && (
          <div className="image-note" title={d.imageNote}>
            <Info size={11} />
            Authentic Commons photograph · cropped responsively
          </div>
        )}
      </div>
      <div className="card-content">
        <div className="card-title-row">
          <div>
            <button className="card-title" onClick={() => onInspect(d)}>
              {d.name}
            </button>
            <span className="card-location">
              <MapPin size={11} />
              {d.area}
            </span>
          </div>
          <button
            className="score-button"
            onClick={() => onInspect(d)}
            aria-label={`Explain ${result.score ?? "unavailable"} suitability score for ${d.name}`}
          >
            <ScoreRing score={result.score} small />
          </button>
        </div>
        <div className="card-meta">
          <span>
            <Clock3 size={12} />
            {d.durationMinutes
              ? `${(d.durationMinutes / 60) % 1 ? (d.durationMinutes / 60).toFixed(1) : d.durationMinutes / 60} hrs`
              : "Duration unknown"}
            {d.durationStatus === "estimated" ? " est." : ""}
          </span>
          <span>
            {d.environment === "indoor" ? (
              <Umbrella size={12} />
            ) : (
              <Sun size={12} />
            )}
            <span className="capitalize">{d.environment}</span>
          </span>
        </div>
        <p className="card-description">{d.description}</p>
        <div
          className={`card-caution ${result.category === "Budget Caution" || d.bookingRequired ? "amber" : ""}`}
        >
          <Info size={12} />
          <span>
            {isClosed(d, preferences.date)
              ? "Reported closed · excluded from itineraries."
              : result.category === "Budget Caution"
                ? d.variableCosts
                  ? "Free to explore; paid venue expenses vary."
                  : "Admission leaves too little for food & travel."
                : d.bookingRequired
                  ? "Book ahead · timed entry, non-refundable tickets."
                  : d.environment === "outdoor"
                    ? "Weather-dependent · check before heading out."
                    : "Free permanent collection; special shows may cost."}
          </span>
        </div>
        <div className="card-bottom">
          <div className="card-price">
            <strong>
              {d.admission === null ? (
                "Unknown"
              ) : d.admission === 0 ? (
                "Free"
              ) : (
                <>
                  <small>{d.priceType === "from" ? "from " : ""}</small>
                  {money(d.admission)}
                </>
              )}
            </strong>
            <span>
              {d.admission === 0
                ? "general admission"
                : d.admission === null
                  ? "admission unavailable"
                  : d.priceType === "from"
                    ? "advertised minimum"
                    : "general admission"}
            </span>
          </div>
          <button
            className={`add-plan ${added ? "added" : ""}`}
            onClick={() => addDestination(d)}
            disabled={isClosed(d, preferences.date) || added}
          >
            {added ? <Check size={15} /> : <Plus size={15} />}{" "}
            {added ? "In your plan" : "Add to plan"}
          </button>
        </div>
        <button className="card-source" onClick={() => onInspect(d)}>
          <ShieldCheck size={12} />
          {d.verifiedAt
            ? `Source-checked ${formatDate(d.verifiedAt)}`
            : d.datasetDate
              ? `Pre-researched · ${formatDate(d.datasetDate)}`
              : "Verification date unavailable"}
          <ChevronRight size={12} />
        </button>
      </div>
    </article>
  );
}
