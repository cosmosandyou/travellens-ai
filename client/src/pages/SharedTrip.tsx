import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, CloudRain, ExternalLink, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DestinationImage, EmptyState, PageIntro } from "@/components/travel/Common";
import { checkSharedTrip, getSharedTrip, type SharedTripResponse } from "@/features/travel/backend";
import { formatDate, formatTime } from "@/features/travel/engine";
import type { Destination } from "@/features/travel/types";

export default function SharedTrip() {
  const { shareId = "" } = useParams<{ shareId: string }>();
  const [shared, setShared] = useState<SharedTripResponse | null>(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!shareId) return;
    void getSharedTrip(shareId)
      .then(setShared)
      .catch(e => setError(e instanceof Error ? e.message : "Shared itinerary unavailable."));
  }, [shareId]);

  const byId = useMemo(
    () => new Map((shared?.destinations ?? []).map(d => [d.id, d])),
    [shared?.destinations]
  );
  async function runCheck() {
    setChecking(true);
    try {
      const result = await checkSharedTrip(shareId);
      setShared(current => (current ? { ...current, lastCheckedAt: result.checkedAt, latestCheck: result } : current));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The server check could not complete.");
    } finally {
      setChecking(false);
    }
  }

  if (error)
    return (
      <EmptyState
        icon={<ShieldCheck size={28} />}
        title="This shared trip is unavailable."
        description={error}
      >
        <Link href="/" className="button-link">
          Discover Dublin
          <ArrowLeft size={15} />
        </Link>
      </EmptyState>
    );
  if (!shared)
    return (
      <div className="empty-state">
        <Loader2 className="spin" size={28} />
        <h3>Loading shared itinerary…</h3>
        <p>Fetching the read-only trip snapshot from TravelLens.</p>
      </div>
    );

  return (
    <>
      <PageIntro
        eyebrow="READ-ONLY SHARED ITINERARY"
        title={shared.title}
        description={`${shared.trip.preferences.city} · ${shared.trip.preferences.days} ${shared.trip.preferences.days === 1 ? "day" : "days"} · shared by link`}
      >
        <Link href="/planner" className="button-link">
          Build your own
          <ArrowLeft size={15} />
        </Link>
      </PageIntro>
      <div className="info-box">
        <ShieldCheck size={17} />
        <p>
          This is an anonymous read-only snapshot. Anyone with this link can view it; no account or private trip library is attached.
        </p>
      </div>
      <section className="shared-trip-panel">
        <div className="shared-trip-heading">
          <div>
            <span className="eyebrow">SERVER CONDITION CHECK</span>
            <h2>Weather-aware, not a promise.</h2>
            <p>
              The server checks Open-Meteo forecasts and the shared itinerary’s existing closure data. It does not book tickets or verify attraction websites.
            </p>
          </div>
          <Button variant="outline" onClick={runCheck} disabled={checking}>
            {checking ? <Loader2 className="spin" size={15} /> : <RefreshCw size={15} />}
            {checking ? "Checking…" : "Check conditions"}
          </Button>
        </div>
        {shared.latestCheck && (
          <div className="shared-check-result">
            <span className="tag teal"><CloudRain size={12} /> Checked {new Date(shared.latestCheck.checkedAt).toLocaleString("en-IE")}</span>
            {shared.latestCheck.messages.map(message => <p key={message}>{message}</p>)}
          </div>
        )}
      </section>
      <div className="section-header">
        <div>
          <h2>Your shared day</h2>
          <p>Suggested times and costs remain labelled as planning estimates.</p>
        </div>
        <span className="source-count"><ExternalLink size={12} /> Read-only link</span>
      </div>
      <div className="trip-timeline compact shared-timeline">
        {shared.trip.days.map((day, index) => (
          <section className="itinerary-day" key={day.date}>
            <div className="day-heading">
              <span className="day-number">{index + 1}</span>
              <div><h3>Day {index + 1}<span> · {formatDate(day.date)}</span></h3><p>{day.activities.filter(a => a.type === "visit").length} places</p></div>
            </div>
            <div className="activity-list">
              {day.activities.map(activity => {
                const destination = activity.destinationId ? byId.get(activity.destinationId) : undefined;
                return (
                  <article className={`activity ${activity.type}`} key={activity.id}>
                    <div className="activity-time"><strong>{formatTime(activity.start)}</strong><span>{activity.duration} min</span></div>
                    <div className="activity-content">
                      <div className="activity-title-row">
                        <div className="shared-activity-title">
                          {destination && <DestinationImage destination={destination as Destination} className="activity-thumb" />}
                          <div><strong className="activity-title">{activity.title}</strong><span className="activity-subtitle">{destination?.area ?? "Shared trip activity"}</span></div>
                        </div>
                        <span className="activity-cost">{activity.cost === null ? "Unknown" : activity.cost === 0 ? "Free" : `€${activity.cost.toFixed(2)}`}<small>{activity.costType}</small></span>
                      </div>
                      <p className="activity-note">{activity.note}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
