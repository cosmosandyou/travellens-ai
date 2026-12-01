import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowDownToLine,
  ArrowRight,
  Bookmark,
  CalendarDays,
  Clock3,
  MapPin,
  Route,
  ShieldCheck,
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
import { EmptyState, PageIntro } from "@/components/travel/Common";
import DestinationCard from "@/components/travel/DestinationCard";
import { useTravel } from "@/features/travel/TravelContext";
import { downloadJSON } from "@/features/travel/data";
import { formatDate, money, tripTotals } from "@/features/travel/engine";
import type { Destination } from "@/features/travel/types";
export default function Saved({
  onInspect,
}: {
  onInspect: (d: Destination) => void;
}) {
  const { savedTrips, savedIds, destinations, openTrip, deleteTrip } =
    useTravel();
  const [, navigate] = useLocation();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const savedPlaces = destinations.filter(d => savedIds.includes(d.id));
  return (
    <>
      <PageIntro
        eyebrow="THE PLACES THAT STAY WITH YOU."
        title="Good ideas, kept close."
        description="Your saved itineraries and favourite places, right here on this device."
      >
        <Button
          variant="outline"
          disabled={!savedTrips.length}
          onClick={() =>
            downloadJSON("travellens-saved-trips.json", savedTrips)
          }
        >
          <ArrowDownToLine size={15} />
          Export all trips
        </Button>
      </PageIntro>
      <div className="info-box">
        <ShieldCheck size={17} />
        <p>
          Saved locally, without an account. Trips do not sync across devices
          and can be lost if browser storage is cleared. Export a copy to keep
          them safe. Editing a draft does not change its saved version until you
          approve an update.
        </p>
      </div>
      <div className="section-header">
        <div>
          <h2>
            Your itineraries
            <span className="heading-count">{savedTrips.length}</span>
          </h2>
          <p>Ready for your next little adventure.</p>
        </div>
        <Link href="/planner" className="text-link">
          Plan another day
          <ArrowRight size={14} />
        </Link>
      </div>
      {savedTrips.length ? (
        <div className="saved-trip-grid">
          {savedTrips.map(t => {
            const totals = tripTotals(t);
            return (
              <article className="saved-trip-card" key={t.id}>
                <div className="saved-trip-cover">
                  <img src="/images/dublin.jpg" alt="Dublin at sunset" />
                  <span className={`tag ${t.simulated ? "amber" : "light"}`}>
                    {t.simulated
                      ? "Simulated plan"
                      : `${t.preferences.days}-day itinerary`}
                  </span>
                  <button
                    className="save-place"
                    aria-label={`Delete ${t.name}`}
                    onClick={() => setDeleteId(t.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="saved-trip-body">
                  <span className="eyebrow">{t.preferences.city}, IRELAND</span>
                  <h3>{t.name}</h3>
                  <div className="saved-meta">
                    <span>
                      <CalendarDays size={14} />
                      {formatDate(t.preferences.date)}
                    </span>
                    <span>
                      <Route size={14} />
                      {
                        t.days
                          .flatMap(d => d.activities)
                          .filter(a => a.type === "visit").length
                      }{" "}
                      places
                    </span>
                  </div>
                  <div className="saved-cost">
                    <span>
                      {totals.complete
                        ? "Estimated total"
                        : "Known subtotal · incomplete"}
                      <strong>
                        {totals.minimum ? "From " : ""}
                        {money(totals.total)}
                      </strong>
                    </span>
                    <span>
                      Budget<strong>{money(t.preferences.budget)}</strong>
                    </span>
                  </div>
                  <div className="saved-trip-actions">
                    <button
                      className="icon-btn"
                      aria-label={`Export ${t.name}`}
                      onClick={() =>
                        downloadJSON(`travellens-trip-${t.id}.json`, t)
                      }
                    >
                      <ArrowDownToLine size={17} />
                    </button>
                    <Button
                      onClick={() => {
                        openTrip(t);
                        navigate("/planner");
                      }}
                    >
                      Open trip
                      <ArrowRight size={15} />
                    </Button>
                  </div>
                  <span className="saved-at">
                    Saved from a plan created{" "}
                    {new Date(t.createdAt).toLocaleDateString("en-IE")}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Bookmark size={29} />}
          title="A good day is worth saving."
          description="Generate an itinerary, make it yours and save it here. No account required."
        >
          <Link href="/planner" className="button-link">
            Build my first itinerary
            <ArrowRight size={15} />
          </Link>
        </EmptyState>
      )}
      <div className="section-header">
        <div>
          <h2>
            Your saved places
            <span className="heading-count">{savedPlaces.length}</span>
          </h2>
          <p>Little discoveries you’d like to come back to.</p>
        </div>
      </div>
      {savedPlaces.length ? (
        <div className="destination-grid">
          {savedPlaces.map(d => (
            <DestinationCard destination={d} key={d.id} onInspect={onInspect} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<MapPin size={27} />}
          title="Keep a little inspiration."
          description="Tap the bookmark on any destination card to save it here."
        >
          <Link href="/" className="text-link">
            Discover Dublin
            <ArrowRight size={15} />
          </Link>
        </EmptyState>
      )}
      <Dialog
        open={deleteId !== null}
        onOpenChange={open => {
          if (!open) setDeleteId(null);
        }}
      >
        <DialogContent className="confirm-dialog">
          <DialogHeader>
            <DialogTitle>Delete this saved itinerary?</DialogTitle>
            <DialogDescription>
              This removes the saved copy from this browser. Export it first if
              you want a backup. Your current draft and other trips are not
              changed.
            </DialogDescription>
          </DialogHeader>
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Keep trip
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteId) deleteTrip(deleteId);
                setDeleteId(null);
              }}
            >
              <Trash2 size={15} />
              Delete saved trip
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
