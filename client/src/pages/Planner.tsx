import { useMemo, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  CloudRain,
  Coffee,
  DoorClosed,
  Info,
  Leaf,
  MapPin,
  Plus,
  RefreshCw,
  Route,
  Save,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DestinationImage,
  EmptyState,
  PageIntro,
  ScoreRing,
} from "@/components/travel/Common";
import { useTravel } from "@/features/travel/TravelContext";
import { createShareLink } from "@/features/travel/backend";
import { downloadJSON } from "@/features/travel/data";
import {
  formatDate,
  formatTime,
  isClosed,
  money,
  scoreDestination,
  simulateTrip,
  tripTotals,
  comparableCostDelta,
  tripCostLabel,
} from "@/features/travel/engine";
import type {
  Conditions,
  Destination,
  Scenario,
  Trip,
} from "@/features/travel/types";

export function BudgetBreakdown({
  trip,
  compact = false,
}: {
  trip: Trip;
  compact?: boolean;
}) {
  const totals = tripTotals(trip);
  const over = totals.total > trip.preferences.budget;
  const remaining = trip.preferences.budget - totals.total;
  return (
    <section className={`budget-panel ${compact ? "compact" : ""}`}>
      <div className="panel-heading">
        <span className="panel-icon">
          <Wallet size={18} />
        </span>
        <h3>Your budget, in perspective.</h3>
      </div>
      <div className="budget-total">
        <strong>
          {totals.minimum ? "From " : ""}
          {money(totals.total)}
        </strong>
        <span>
          {!totals.complete
            ? "known subtotal · incomplete"
            : totals.minimum
              ? "estimated total at minimum admission"
              : "estimated trip total"}
        </span>
      </div>
      <div className={`budget-track ${over ? "over" : ""}`}>
        <span
          style={{
            width: `${Math.min(100, (totals.total / Math.max(1, trip.preferences.budget)) * 100)}%`,
          }}
        />
      </div>
      <p className={`budget-remaining ${over ? "error-text" : ""}`}>
        {over
          ? `${money(-remaining)} above your budget`
          : `${money(remaining)} remaining from ${money(trip.preferences.budget)}`}
        {!totals.complete && " before unknown costs"}
      </p>
      <div className="cost-lines">
        <div>
          <span>
            Admission
            {totals.minimum
              ? " · advertised minimum"
              : " · verified / pre-researched"}
          </span>
          <strong>{money(totals.admission)}</strong>
        </div>
        <div>
          <span>
            Food & breaks <em>Estimated</em>
          </span>
          <strong>{money(totals.food)}</strong>
        </div>
        <div>
          <span>
            Local transport <em>Estimated</em>
          </span>
          <strong>{money(totals.transport)}</strong>
        </div>
      </div>
      <p className="footnote">
        <Info size={12} />
        {!totals.complete
          ? "Admission or optional venue expenses are unknown. This is not a complete budget; unknown does not mean free."
          : totals.minimum
            ? "Advertised “from” prices can increase. Ticket slots, meals and transport are not reserved or guaranteed."
            : "Food, transport and transfer times are planning estimates, not quotes. Accommodation and travel to Dublin are excluded."}
      </p>
    </section>
  );
}
export function TripTimeline({
  trip,
  editable = false,
  compact = false,
  conditions = {},
  onInspect,
}: {
  trip: Trip;
  editable?: boolean;
  compact?: boolean;
  conditions?: Conditions;
  onInspect?: (d: Destination) => void;
}) {
  const {
    destinations,
    weather,
    removeActivity,
    replaceActivity,
    addDestination,
  } = useTravel();
  const usedIds = trip.days.flatMap(d =>
    d.activities.map(a => a.destinationId)
  );
  return (
    <div className={`trip-timeline ${compact ? "compact" : ""}`}>
      {trip.days.map((day, dayIndex) => (
        <section className="itinerary-day" key={day.date}>
          <div className="day-heading">
            <span className="day-number">{dayIndex + 1}</span>
            <div>
              <h3>
                Day {dayIndex + 1}
                <span> · {formatDate(day.date)}</span>
              </h3>
              <p>
                {day.activities.filter(a => a.type === "visit").length} places ·
                suggested times, not bookings
              </p>
            </div>
            <CalendarDays size={17} />
          </div>
          {day.activities.length ? (
            <div className="activity-list">
              {day.activities.map(activity => {
                const d = destinations.find(
                  d => d.id === activity.destinationId
                );
                const result = d
                  ? scoreDestination(
                      d,
                      { ...trip.preferences, date: day.date },
                      trip.name.includes("demo baseline") ? null : weather,
                      Object.keys(conditions).length
                        ? conditions
                        : (trip.conditions ?? {})
                    )
                  : null;
                return (
                  <article
                    className={`activity ${activity.type}`}
                    key={activity.id}
                  >
                    <div className="activity-time">
                      <strong>{formatTime(activity.start)}</strong>
                      <span>{activity.duration} min</span>
                    </div>
                    <span className="timeline-dot">
                      {activity.type === "meal" ? (
                        <Coffee size={13} />
                      ) : activity.type === "rest" ? (
                        <Leaf size={13} />
                      ) : (
                        <MapPin size={13} />
                      )}
                    </span>
                    <div className="activity-content">
                      <div className="activity-title-row">
                        <div>
                          {activity.type === "visit" &&
                            d &&
                            !compact &&
                            d.image && (
                              <DestinationImage
                                destination={d}
                                className="activity-thumb"
                              />
                            )}
                          <div>
                            <button
                              className="activity-title"
                              disabled={!d || !onInspect}
                              onClick={() => d && onInspect?.(d)}
                            >
                              {activity.title}
                            </button>
                            <span className="activity-subtitle">
                              {activity.type === "visit"
                                ? (d?.area ??
                                  "Original destination data not loaded")
                                : activity.type === "meal"
                                  ? "Food allowance · choose your own spot"
                                  : "A little space in the day"}
                            </span>
                          </div>
                        </div>
                        <span className="activity-cost">
                          {activity.cost === null
                            ? "Unknown"
                            : activity.cost === 0
                              ? "Free"
                              : `${activity.costType === "minimum" ? "From " : ""}${money(activity.cost)}`}
                          <small>
                            {activity.costType === "estimated"
                              ? "estimated"
                              : activity.costType === "minimum"
                                ? "minimum"
                                : activity.costType === "unavailable"
                                  ? "unavailable"
                                  : activity.costType === "pre-researched"
                                    ? "pre-researched"
                                    : "source-checked"}
                          </small>
                        </span>
                      </div>
                      <p className="activity-note">{activity.note}</p>
                      {d?.bookingRequired && (
                        <span className="booking-notice">
                          <Info size={12} />
                          Timed entry · book ahead
                        </span>
                      )}
                      {result && (
                        <div className="activity-score">
                          <span className="fit-dot" />
                          {result.score ?? "—"}/100 personal fit{" "}
                          <span>· {result.classification}</span>
                        </div>
                      )}
                      {editable && (
                        <div className="activity-actions">
                          {activity.type === "visit" && (
                            <label className="replace-control">
                              <RefreshCw size={12} />
                              <select
                                aria-label={`Replace ${activity.title}`}
                                value=""
                                onChange={e =>
                                  replaceActivity(
                                    dayIndex,
                                    activity.id,
                                    e.target.value
                                  )
                                }
                              >
                                <option value="" disabled>
                                  Replace destination
                                </option>
                                {destinations
                                  .filter(
                                    d =>
                                      d.city === trip.preferences.city &&
                                      !usedIds.includes(d.id) &&
                                      !isClosed(d, day.date, trip.conditions) &&
                                      (!trip.conditions?.heavyRain ||
                                        d.environment === "indoor")
                                  )
                                  .map(d => (
                                    <option key={d.id} value={d.id}>
                                      {d.name}
                                    </option>
                                  ))}
                              </select>
                            </label>
                          )}
                          <button
                            className="remove-activity"
                            onClick={() =>
                              removeActivity(dayIndex, activity.id)
                            }
                            aria-label={`Remove ${activity.title}`}
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-day">
              <CompassSmall />
              <p>
                No destinations fit this day yet. Broaden your preferences or
                import more places.
              </p>
            </div>
          )}
          {editable && (
            <label className="add-activity">
              <Plus size={16} />
              <select
                aria-label={`Add destination to day ${dayIndex + 1}`}
                value=""
                onChange={e => {
                  const d = destinations.find(d => d.id === e.target.value);
                  if (d) addDestination(d, dayIndex);
                }}
              >
                <option value="" disabled>
                  Add a destination to this day
                </option>
                {destinations
                  .filter(
                    d =>
                      d.city === trip.preferences.city &&
                      !usedIds.includes(d.id) &&
                      !isClosed(d, day.date, trip.conditions) &&
                      (!trip.conditions?.heavyRain ||
                        d.environment === "indoor")
                  )
                  .map(d => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </section>
      ))}
    </div>
  );
}
function CompassSmall() {
  return <MapPin size={20} />;
}
const scenarios: {
  id: Scenario;
  title: string;
  detail: string;
  icon: typeof CloudRain;
}[] = [
  {
    id: "rain",
    title: "Heavy rain",
    detail: "Find a little shelter",
    icon: CloudRain,
  },
  {
    id: "budget",
    title: "Reduced budget",
    detail: "40% less to spend",
    icon: Wallet,
  },
  {
    id: "closure",
    title: "Attraction closure",
    detail: "Make a new discovery",
    icon: DoorClosed,
  },
  {
    id: "time",
    title: "Less time",
    detail: "Make it a 3-hour visit",
    icon: Clock3,
  },
];
export default function Planner({
  onPreferences,
  onInspect,
}: {
  onPreferences: () => void;
  onInspect: (d: Destination) => void;
}) {
  const {
    trip,
    preferences,
    destinations,
    weather,
    generate,
    saveTrip,
    savedTrips,
    applySimulation,
  } = useTravel();
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [closedId, setClosedId] = useState("");
  const [confirm, setConfirm] = useState<"save" | "adapt" | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const result = useMemo(
    () =>
      trip && scenario
        ? simulateTrip(
            trip,
            scenario,
            destinations,
            trip.name.includes("demo baseline") ? null : weather,
            closedId || undefined
          )
        : null,
    [trip, scenario, destinations, weather, closedId]
  );
  const isSaved = !!trip && savedTrips.some(t => t.id === trip.id);
  const delta = trip && result ? comparableCostDelta(trip, result.trip) : null;
  function save() {
    if (isSaved) setConfirm("save");
    else saveTrip();
  }
  async function share() {
    if (!trip || shareBusy) return;
    setShareBusy(true);
    try {
      const result = await createShareLink(trip, destinations);
      const url = `${window.location.origin}${result.path}`;
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Share link copied", {
          description: "Anyone with the link can view this read-only itinerary.",
        });
      } catch {
        toast.success("Share link created", { description: url });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create a share link.");
    } finally {
      setShareBusy(false);
    }
  }
  return (
    <>
      <PageIntro
        eyebrow="A LITTLE STRUCTURE. ROOM FOR SERENDIPITY."
        title="A day that feels like you."
        description="Thoughtful stops, sensible spending and a backup for the unexpected."
      >
        <Button variant="outline" onClick={onPreferences}>
          <SlidersHorizontal size={15} />
          Preferences
        </Button>
        <Button
          onClick={() => {
            generate();
            setScenario(null);
          }}
        >
          <Sparkles size={16} />
          {trip ? "Regenerate plan" : "Generate my itinerary"}
        </Button>
      </PageIntro>
      <div className="planner-preferences">
        <span>
          <MapPin size={14} />
          {preferences.city}
        </span>
        <span>
          <CalendarDays size={14} />
          {formatDate(preferences.date)} · {preferences.days}{" "}
          {preferences.days === 1 ? "day" : "days"}
        </span>
        <span>
          <Wallet size={14} />
          {money(preferences.budget)} total
        </span>
        <span>
          <Route size={14} />
          {preferences.transport === "walking-public"
            ? "Walking + public transport"
            : preferences.transport}
        </span>
        <button onClick={onPreferences}>
          Edit preferences
          <ChevronDown size={13} />
        </button>
      </div>
      {!trip ? (
        <div className="planner-empty">
          <div className="planner-empty-art">
            <Route size={58} />
            <span>
              <Leaf size={24} />
            </span>
            <span>
              <Coffee size={22} />
            </span>
            <span>
              <MapPin size={23} />
            </span>
          </div>
          <h2>
            Good days don’t happen
            <br />
            by spreadsheet.
          </h2>
          <p>
            Tell us what you love. We’ll connect the places, the practical bits
            and the pauses in between.
          </p>
          <Button
            size="lg"
            onClick={() => {
              generate();
              setScenario(null);
            }}
          >
            <Sparkles size={17} />
            Build my Dublin day
            <ArrowRight size={16} />
          </Button>
          <span className="footnote">
            Deterministic planning. No AI calls. No account setup.
          </span>
        </div>
      ) : (
        <>
          <div className="plan-heading">
            <div>
              <span className={`tag ${trip.simulated ? "amber" : "green"}`}>
                {trip.simulated
                  ? "Simulated conditions"
                  : trip.name.includes("demo baseline")
                    ? "Demo baseline · weather excluded"
                    : "Your editable draft"}
              </span>
              <h2>{trip.name}</h2>
              <p>
                {trip.preferences.days}{" "}
                {trip.preferences.days === 1 ? "day" : "days"} ·{" "}
                {
                  trip.days
                    .flatMap(d => d.activities)
                    .filter(a => a.type === "visit").length
                }{" "}
                places · {trip.preferences.pace} pace
              </p>
            </div>
            <div className="plan-actions">
              <Button
                variant="outline"
                onClick={() => downloadJSON("travellens-itinerary.json", trip)}
              >
                <ArrowDownToLine size={15} />
                <span>Export</span>
              </Button>
              <Button variant="outline" onClick={share} disabled={shareBusy}>
                <Share2 size={15} />
                {shareBusy ? "Creating…" : "Share"}
              </Button>
              <Button onClick={save}>
                <Save size={15} />
                {isSaved ? "Update saved trip" : "Save this trip"}
              </Button>
            </div>
          </div>
          {JSON.stringify(trip.preferences) !== JSON.stringify(preferences) && (
            <div className="info-box amber">
              <Info size={16} />
              <p>
                Your preferences have changed. This draft still uses its
                original settings. Regenerate to apply your new preferences;
                saved trips are unaffected.
              </p>
            </div>
          )}
          <div className="planner-layout">
            <div>
              <TripTimeline trip={trip} editable onInspect={onInspect} />
            </div>
            <aside className="planner-aside">
              <BudgetBreakdown trip={trip} />
              <div className="plan-assurance">
                <ShieldCheck size={22} />
                <h4>A plan, not a promise.</h4>
                <p>
                  Confirm opening times, transport and ticket availability
                  before leaving. We’ll always show what’s known and what’s
                  estimated.
                </p>
              </div>
            </aside>
          </div>
          {trip.warnings.length > 0 && (
            <details className="planning-notes">
              <summary>
                <Info size={15} />
                Planning notes & limitations <span>{trip.warnings.length}</span>
                <ChevronDown size={14} />
              </summary>
              <div>
                {trip.warnings.map(w => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            </details>
          )}
          <section className="simulator" id="what-if">
            <div className="simulator-heading">
              <div>
                <span className="eyebrow">THE WHAT-IF LAB</span>
                <h2>
                  Plans change.
                  <br />
                  <span>Good ones adapt.</span>
                </h2>
                <p>
                  A little rain? A smaller budget? See a better version of your
                  day.
                </p>
              </div>
              <div className="simulator-mark">
                <Route size={56} />
                <span>
                  <Sparkles size={21} />
                </span>
              </div>
            </div>
            <div className="scenario-buttons">
              {scenarios.map(s => (
                <button
                  className={scenario === s.id ? "active" : ""}
                  key={s.id}
                  onClick={() => setScenario(s.id)}
                >
                  <s.icon size={22} />
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.detail}</small>
                  </span>
                  {scenario === s.id && <Check size={17} />}
                </button>
              ))}
            </div>
            {scenario === "closure" && (
              <label className="closure-select">
                Attraction to close in simulation
                <select
                  value={
                    closedId ||
                    trip.days
                      .flatMap(d => d.activities)
                      .find(a => a.destinationId)?.destinationId ||
                    destinations[0]?.id
                  }
                  onChange={e => setClosedId(e.target.value)}
                >
                  {destinations
                    .filter(d => d.city === trip.preferences.city)
                    .map(d => (
                      <option value={d.id} key={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {result && (
              <div className="simulation-result">
                <div className="simulation-status">
                  <span className="tag amber">
                    <Info size={12} />
                    Simulation · not live conditions
                  </span>
                  <span
                    className={`cost-delta ${delta !== null && delta <= 0 ? "green" : "amber"}`}
                  >
                    {delta === null
                      ? "Cost difference unavailable"
                      : delta < 0
                        ? `${money(-delta)} less`
                        : delta > 0
                          ? `${money(delta)} more`
                          : "Same estimated cost"}
                  </span>
                </div>
                <div className="affected-summary">
                  <strong>
                    {result.affected.length
                      ? "Potentially affected:"
                      : "No original stop directly affected."}
                  </strong>
                  {result.affected.map(a => (
                    <span key={a}>{a}</span>
                  ))}
                </div>
                <div className="comparison-grid">
                  <div className="comparison-column">
                    <div className="comparison-title">
                      <span>01</span>
                      <div>
                        <h3>Your original plan</h3>
                        <p>Unchanged until you approve</p>
                      </div>
                      <strong>{tripCostLabel(trip)}</strong>
                    </div>
                    <TripTimeline trip={trip} compact onInspect={onInspect} />
                  </div>
                  <div className="comparison-column adapted">
                    <div className="comparison-title">
                      <span>02</span>
                      <div>
                        <h3>Your adapted plan</h3>
                        <p>
                          {scenario === "rain"
                            ? "A little less rain. A little more art."
                            : "Rebuilt around your new conditions"}
                        </p>
                      </div>
                      <strong>{tripCostLabel(result.trip)}</strong>
                    </div>
                    <TripTimeline
                      trip={result.trip}
                      compact
                      conditions={result.conditions}
                      onInspect={onInspect}
                    />
                  </div>
                </div>
                <div className="simulation-explanation">
                  <h3>
                    <Sparkles size={16} />
                    Why your day changed
                  </h3>
                  {result.changes.map(c => (
                    <p key={c}>{c}</p>
                  ))}
                  {result.trip.warnings
                    .filter(w => w.startsWith("Day"))
                    .map(w => (
                      <p key={w}>{w}</p>
                    ))}
                </div>
                <div className="simulation-footer">
                  <p>
                    <ShieldCheck size={15} />
                    Your saved trip stays untouched until you explicitly
                    approve.
                  </p>
                  <Button onClick={() => setConfirm("adapt")}>
                    Use adapted itinerary
                    <ArrowRight size={16} />
                  </Button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
      <Dialog
        open={confirm !== null}
        onOpenChange={open => {
          if (!open) setConfirm(null);
        }}
      >
        <DialogContent className="confirm-dialog">
          <DialogHeader>
            <DialogTitle>
              {confirm === "save"
                ? "Replace your saved itinerary?"
                : isSaved
                  ? "Approve and replace your saved trip?"
                  : "Use this adapted itinerary?"}
            </DialogTitle>
            <DialogDescription>
              {confirm === "save"
                ? "This replaces the saved version with your current draft on this device. Export the original first if you want to keep both."
                : isSaved
                  ? "The adapted plan will replace this saved itinerary only after you approve. Simulated conditions remain labelled. Export the original first to retain both."
                  : "This updates only your working draft. You can save it afterwards; no other saved trips are changed."}
            </DialogDescription>
          </DialogHeader>
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Keep original
            </Button>
            <Button
              onClick={() => {
                if (confirm === "save") saveTrip(true);
                else if (result) {
                  applySimulation(result, isSaved);
                  setScenario(null);
                }
                setConfirm(null);
              }}
            >
              <Check size={16} />
              {confirm === "save" || isSaved
                ? "Approve replacement"
                : "Apply to my draft"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
