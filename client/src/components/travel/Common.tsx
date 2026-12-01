import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CloudRain,
  ExternalLink,
  Info,
  Leaf,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTravel } from "@/features/travel/TravelContext";
import {
  downloadJSON,
  importError,
  parseDataset,
  parsePreferences,
} from "@/features/travel/data";
import {
  formatDate,
  formatTime,
  isClosed,
  money,
  scoreDestination,
} from "@/features/travel/engine";
import { INTERESTS } from "@/features/travel/types";
import type {
  Conditions,
  Destination,
  Preferences,
  Suitability,
} from "@/features/travel/types";

export function DestinationImage({
  destination,
  className,
}: {
  destination: Destination;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!destination.image || failed) {
    return (
      <div className={`image-fallback ${className ?? ""}`} role="img" aria-label={`${destination.name} photograph unavailable`}>
        <span>PHOTO UNAVAILABLE</span>
        <strong>{destination.name}</strong>
      </div>
    );
  }
  return (
    <img
      className={className}
      src={destination.image}
      alt={destination.imageAlt ?? destination.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function CategoryBadge({ category }: { category: string }) {
  const tone = /Closed|Poor/.test(category)
    ? "red"
    : /Caution/.test(category)
      ? "amber"
      : /Hidden/.test(category)
        ? "teal"
        : /Insufficient/.test(category)
          ? "neutral"
          : "green";
  return (
    <span className={`tag ${tone}`}>
      {/Caution|Closed/.test(category) ? (
        <Info size={11} />
      ) : /Hidden/.test(category) ? (
        <Sparkles size={11} />
      ) : (
        <CheckCircle2 size={11} />
      )}
      {category}
    </span>
  );
}
export function ScoreRing({
  score,
  small = false,
}: {
  score: number | null;
  small?: boolean;
}) {
  return (
    <div
      className={`score-ring ${small ? "small" : ""} ${score !== null && score < 50 ? "low" : ""}`}
      style={{ "--score": `${score ?? 0}%` } as React.CSSProperties}
    >
      <span>
        {score ?? "—"}
        <small>{small ? "FIT" : "/ 100"}</small>
      </span>
    </div>
  );
}
export function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-intro">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="intro-actions">{children}</div>
    </div>
  );
}
export function EmptyState({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function SourceLinks({ destination }: { destination: Destination }) {
  return (
    <div className="source-section">
      <div className="source-heading">
        <ShieldCheck size={16} />
        <strong>Source transparency</strong>
        <span className="tag neutral">
          {destination.provenance === "verified"
            ? "Official-source checked"
            : "Pre-researched"}
        </span>
      </div>
      <p>
        {destination.verifiedAt
          ? `Last independent source check: ${formatDate(destination.verifiedAt)}. Details can change; confirm before visiting.`
          : destination.datasetDate
            ? `Pre-researched dataset dated ${formatDate(destination.datasetDate)}. Independent verification date unavailable; confirm before travelling.`
            : "Verification date unavailable. Confirm directly before travelling."}
      </p>
      <div className="source-links">
        {destination.sources.length ? (
          destination.sources.map(s => (
            <a
              key={s.url}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {s.label}
              <ExternalLink size={13} />
            </a>
          ))
        ) : (
          <span>No source links supplied.</span>
        )}
      </div>
    </div>
  );
}
export function FactorBreakdown({ result }: { result: Suitability }) {
  return (
    <>
      <div className="factor-list">
        {result.factors.map(f => (
          <div
            className={`factor ${f.value === null ? "unavailable" : ""}`}
            key={f.key}
          >
            <div className="factor-title">
              <strong>{f.label}</strong>
              <span>
                {f.value === null ? "Excluded" : `${f.value}/100`}{" "}
                <small>
                  {f.value !== null
                    ? `· ${f.effectiveWeight.toFixed(1)}% weight`
                    : `· default ${f.baseWeight}%`}
                </small>
              </span>
            </div>
            <div className="factor-track">
              <span style={{ width: `${f.value ?? 0}%` }} />
            </div>
            <p>{f.reason}</p>
            <span className={`micro-label ${f.status}`}>
              {f.status === "logic" ? "Recommendation logic" : f.status}
            </span>
          </div>
        ))}
      </div>
      <div className="info-box">
        <Info size={16} />
        <p>
          Unavailable factors are excluded and the remaining weights are
          redistributed proportionally. This is{" "}
          <strong>personal suitability</strong>, not a public rating or
          confidence score.
        </p>
      </div>
    </>
  );
}
export function DestinationDetails({
  destination,
  onClose,
  conditions = {},
}: {
  destination: Destination | null;
  onClose: () => void;
  conditions?: Conditions;
}) {
  const {
    preferences,
    weather,
    destinations,
    addDestination,
    savedIds,
    toggleDestination,
  } = useTravel();
  if (!destination) return null;
  const d = destination;
  const result = scoreDestination(d, preferences, weather, conditions);
  const alternative = destinations.find(
    x => x.id === d.alternativeId && !isClosed(x, preferences.date)
  );
  return (
    <Dialog
      open={!!destination}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="detail-dialog">
        <DialogHeader>
          <DialogTitle>{d.name}</DialogTitle>
          <DialogDescription>
            {d.area} · Personal travel intelligence
          </DialogDescription>
        </DialogHeader>
        {d.image && (
          <div className="detail-image">
            <DestinationImage destination={d} />
            <CategoryBadge category={result.category} />
          </div>
        )}
        {d.imageNote && (
          <p className="image-caution">
            <Info size={13} />
            {d.imageNote}
          </p>
        )}
        <p className="detail-description">{d.description}</p>
        <div className="detail-stats">
          <div>
            <small>ADMISSION</small>
            <strong>
              {d.admission === null
                ? "Unavailable"
                : d.admission === 0
                  ? "Free"
                  : `${d.priceType === "from" ? "From " : ""}${money(d.admission)}`}
            </strong>
            <span>{d.priceNote}</span>
          </div>
          <div>
            <small>VISIT DURATION</small>
            <strong>
              {d.durationMinutes
                ? `${d.durationMinutes} minutes`
                : "Unavailable"}
            </strong>
            <span>{d.durationStatus}</span>
          </div>
          <div>
            <small>ENVIRONMENT</small>
            <strong className="capitalize">{d.environment}</strong>
            <span>
              Accessibility:{" "}
              {d.accessible === null
                ? "unavailable"
                : d.accessible
                  ? "facilities documented"
                  : "limitations reported"}
            </span>
          </div>
        </div>
        <div className="score-summary">
          <ScoreRing score={result.score} />
          <div>
            <div className="eyebrow">YOUR PERSONAL FIT</div>
            <h3>{result.classification}</h3>
            <p>Based on your interests, budget and available evidence.</p>
          </div>
        </div>
        <FactorBreakdown result={result} />
        <section className="detail-block">
          <h3>Know before you go</h3>
          {d.cautions.length ? (
            d.cautions.map(c => (
              <p className="caution-line" key={c}>
                <Info size={15} />
                {c}
              </p>
            ))
          ) : (
            <p>
              No specific cautions supplied. That does not guarantee an
              issue-free visit.
            </p>
          )}
          {d.crowdingCaution && (
            <p className="caution-line">
              <Info size={15} />
              {d.crowdingCaution}
            </p>
          )}
        </section>
        {d.expectation && d.reality && d.sources.length > 0 && (
          <div className="expectation-grid">
            <div>
              <small>THE EXPECTATION</small>
              <p>{d.expectation}</p>
            </div>
            <div>
              <small>THE REALITY · SOURCED</small>
              <p>{d.reality}</p>
            </div>
          </div>
        )}
        {alternative && (
          <div className="alternative">
            <div className="alternative-icon">
              <Leaf size={20} />
            </div>
            <div>
              <small>AN ALTERNATIVE TO CONSIDER</small>
              <strong>{alternative.name}</strong>
              <p>
                {alternative.environment === "indoor"
                  ? "An indoor option"
                  : "An outdoor option"}{" "}
                ·{" "}
                {alternative.admission === null
                  ? "Admission unavailable"
                  : alternative.admission === 0
                    ? "Free general entry"
                    : money(alternative.admission)}
                . A different experience, not a like-for-like replacement.
              </p>
            </div>
            <button
              className="icon-btn"
              title="Add alternative to itinerary"
              onClick={() => addDestination(alternative)}
            >
              <Plus size={18} />
            </button>
          </div>
        )}
        {d.hours && (
          <div className="detail-block">
            <h3>Opening information</h3>
            <p>{d.hours.note}</p>
            <div className="hours-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day, i) => (
                  <span key={day}>
                    <strong>{day}</strong>
                    {d.hours?.weekly[String(i)]
                      ? `${formatTime(d.hours.weekly[String(i)]![0])}–${formatTime(d.hours.weekly[String(i)]![1])}`
                      : "Closed / unavailable"}
                  </span>
                )
              )}
            </div>
          </div>
        )}
        <SourceLinks destination={d} />
        {d.proposedCategory && (
          <p className="footnote">
            Supplied proposed classification: {d.proposedCategory}. Your current
            category is calculated from personal preferences and available
            evidence.
          </p>
        )}
        {d.reviewNote && (
          <div className="info-box amber">
            <Info size={16} />
            <p>{d.reviewNote}</p>
          </div>
        )}
        {d.imageCredit && (
          <p className="photo-credit">
            Photo: {d.imageCredit} · {d.imageLicense}.{" "}
            <a href={d.imageSource ?? undefined} target="_blank" rel="noopener noreferrer">
              View source and license
            </a>
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="outline" onClick={() => toggleDestination(d.id)}>
            {savedIds.includes(d.id) ? <Check size={16} /> : <Plus size={16} />}{" "}
            {savedIds.includes(d.id) ? "Saved place" : "Save place"}
          </Button>
          <Button
            onClick={() => addDestination(d)}
            disabled={isClosed(d, preferences.date)}
          >
            <Plus size={16} />
            Add to itinerary
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function PreferencesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { preferences, setPreferences, destinations } = useTravel();
  const [draft, setDraft] = useState<Preferences>(preferences);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setDraft({ ...preferences, interests: [...preferences.interests] });
      setError("");
    }
  }, [open, preferences]);
  const cities = [...new Set(["Dublin", ...destinations.map(d => d.city)])];
  function update<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    setDraft(p => ({ ...p, [key]: value }));
  }
  function submit() {
    try {
      const valid = parsePreferences(draft);
      setPreferences(valid);
      onOpenChange(false);
    } catch (e) {
      setError(importError(e));
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="preferences-dialog">
        <DialogHeader>
          <div className="dialog-mark">
            <SlidersHorizontal size={22} />
          </div>
          <DialogTitle>Make this trip yours.</DialogTitle>
          <DialogDescription>
            A few preferences. Better recommendations. No account needed.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <label>
            Destination
            <select
              value={draft.city}
              onChange={e => update("city", e.target.value)}
            >
              {cities.map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Travel date
            <input
              type="date"
              value={draft.date}
              onChange={e => update("date", e.target.value)}
            />
          </label>
          <label>
            Number of days
            <select
              value={draft.days}
              onChange={e => update("days", Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7].map(d => (
                <option key={d} value={d}>
                  {d} {d === 1 ? "day" : "days"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Total budget · EUR
            <input
              type="number"
              min="0"
              max="100000"
              value={draft.budget}
              onChange={e => update("budget", Number(e.target.value))}
            />
          </label>
        </div>
        <div className="form-section">
          <div className="section-label">
            What do you love?<span>Select any that feel like you</span>
          </div>
          <div className="interest-options">
            {INTERESTS.map(i => (
              <button
                key={i.id}
                className={`interest-option ${draft.interests.includes(i.id) ? "selected" : ""}`}
                onClick={() =>
                  update(
                    "interests",
                    draft.interests.includes(i.id)
                      ? draft.interests.filter(x => x !== i.id)
                      : [...draft.interests, i.id]
                  )
                }
              >
                {draft.interests.includes(i.id) ? (
                  <Check size={14} />
                ) : (
                  <Plus size={14} />
                )}{" "}
                {i.label}
              </button>
            ))}
          </div>
        </div>
        <div className="form-grid">
          <label>
            Getting around
            <select
              value={draft.transport}
              onChange={e =>
                update("transport", e.target.value as Preferences["transport"])
              }
            >
              <option value="walking-public">Walking + public transport</option>
              <option value="walking">Walking only</option>
              <option value="cycling">Cycling</option>
              <option value="taxi">Taxi / rideshare</option>
            </select>
          </label>
          <label>
            Travel pace
            <select
              value={draft.pace}
              onChange={e =>
                update("pace", e.target.value as Preferences["pace"])
              }
            >
              <option value="relaxed">Relaxed · space to wander</option>
              <option value="balanced">Balanced · a little of both</option>
              <option value="packed">Packed · see more</option>
            </select>
          </label>
        </div>
        <div className="info-box">
          <ShieldCheck size={16} />
          <p>
            Preferences stay in this browser. Changing them updates rankings,
            not existing saved trips. Regenerate your draft to apply new
            preferences.
          </p>
        </div>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>
            Update my preferences
            <ArrowRight size={16} />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function DatasetDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { destinations, importDestinations, resetDataset } = useTravel();
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  async function importFile(event: React.ChangeEvent<HTMLInputElement>) {
    const upload = event.target.files?.[0];
    if (!upload) return;
    setError("");
    try {
      if (upload.size > 2 * 1024 * 1024)
        throw new Error("Please use a JSON file smaller than 2 MB.");
      const data = parseDataset(JSON.parse(await upload.text()));
      importDestinations(data);
      onOpenChange(false);
    } catch (e) {
      setError(importError(e));
    }
    event.target.value = "";
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="preferences-dialog">
        <DialogHeader>
          <div className="dialog-mark">
            <ShieldCheck size={22} />
          </div>
          <DialogTitle>Good trips need good data.</DialogTitle>
          <DialogDescription>
            Transparent sources. No invented details.
          </DialogDescription>
        </DialogHeader>
        <div className="info-box amber">
          <Info size={17} />
          <p>
            <strong>Your supplied Dublin dataset is integrated.</strong> All 15
            destinations, supplied source links, estimated visit durations and
            two reported closures are preserved. The dataset is dated 1 December
            2026. Pre-researched facts are not presented as a new independent
            verification.
          </p>
        </div>
        <div className="data-stat">
          <strong>{destinations.length}</strong>
          <span>
            destinations currently loaded
            <br />
            <small>
              {[...new Set(destinations.map(d => d.city))].join(", ")}
            </small>
          </span>
        </div>
        <p className="body-copy">
          Import a JSON array, or an object with a <code>destinations</code>{" "}
          array. Required fields: <code>id</code>, <code>name</code>,{" "}
          <code>city</code> and <code>environment</code>. Missing facts stay
          unavailable. Known admission needs a <code>priceType</code>. Use the
          export as a complete schema example.
        </p>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          onChange={importFile}
          className="hidden"
        />
        <div className="data-actions">
          <Button onClick={() => file.current?.click()}>
            <Upload size={16} />
            Import JSON dataset
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              downloadJSON("travellens-destinations.json", destinations)
            }
          >
            <ArrowDownToLine size={16} />
            Export current dataset
          </Button>
        </div>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <div className="detail-block">
          <h3>Our evidence rules</h3>
          <p>
            Admission prices and official restrictions are sourced facts. Visit
            durations, meals, transport and transfer times are estimates where
            marked. Suitability and hidden-gem labels are deterministic
            recommendation logic. Reviews, crowding evidence and coordinates are
            unavailable unless supplied with sources.
          </p>
          <p>
            No attraction map is shown without verified coordinates. Live
            weather is a city-level forecast from{" "}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open-Meteo
            </a>
            . It does not verify current attraction closures.
          </p>
        </div>
        <button className="text-link" onClick={resetDataset}>
          Restore the supplied 15-place Dublin dataset
          <ChevronRight size={14} />
        </button>
        <p className="footnote">
          Importing or restoring places does not overwrite saved trips. Reopen
          older trips with their original dataset for full source detail.
        </p>
      </DialogContent>
    </Dialog>
  );
}
