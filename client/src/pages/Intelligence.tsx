import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Info,
  Leaf,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CategoryBadge,
  EmptyState,
  PageIntro,
  ScoreRing,
  SourceLinks,
} from "@/components/travel/Common";
import { useTravel } from "@/features/travel/TravelContext";
import { isClosed, money, scoreDestination } from "@/features/travel/engine";
import type { Destination } from "@/features/travel/types";
export default function Intelligence({
  onInspect,
  onPreferences,
}: {
  onInspect: (d: Destination) => void;
  onPreferences: () => void;
}) {
  const { destinations, preferences, weather, addDestination } = useTravel();
  const [view, setView] = useState("all");
  const items = destinations
    .filter(d => d.city === preferences.city)
    .map(d => ({
      destination: d,
      result: scoreDestination(d, preferences, weather),
    }));
  const visible = items.filter(
    ({ result }) =>
      view === "all" ||
      (view === "cautions" && /Caution|Closed/.test(result.category)) ||
      (view === "matches" && (result.score ?? 0) >= 70)
  );
  const cautionCount = items.filter(({ result }) =>
    /Caution|Closed/.test(result.category)
  ).length;
  const categories = [
    "Highly Recommended",
    "Hidden Gem Candidate",
    "Worth Visiting",
    "Budget Caution",
    "Booking Caution",
    "Crowding Caution",
    "Temporarily Closed",
    "Poor Personal Match",
    "Insufficient Evidence",
  ];
  return (
    <>
      <PageIntro
        eyebrow="THE WHY BEHIND THE WHERE."
        title="A little knowledge goes a long way."
        description="Honest context, useful cautions and an alternative worth considering."
      >
        <Button variant="outline" onClick={onPreferences}>
          <SlidersHorizontal size={15} />
          Personalise insights
        </Button>
      </PageIntro>
      <div className="intel-stats">
        <div>
          <span className="stat-icon green">
            <ShieldCheck size={22} />
          </span>
          <div>
            <strong>{items.length}</strong>
            <span>Source-linked places</span>
          </div>
        </div>
        <div>
          <span className="stat-icon amber">
            <TriangleAlert size={22} />
          </span>
          <div>
            <strong>{cautionCount}</strong>
            <span>Personalised cautions</span>
          </div>
        </div>
        <div>
          <span className="stat-icon teal">
            <Sparkles size={22} />
          </span>
          <div>
            <strong>
              {items.filter(({ result }) => (result.score ?? 0) >= 70).length}
            </strong>
            <span>Strong personal matches</span>
          </div>
        </div>
      </div>
      <div className="intelligence-principle">
        <ShieldCheck size={20} />
        <p>
          <strong>A caution isn’t a condemnation.</strong> A great attraction
          can still be wrong for your budget, expectations or travel style.
          These labels explain your personal fit; they are not public review
          ratings.
        </p>
      </div>
      <div className="section-header">
        <div>
          <h2>Know the story before you go.</h2>
          <p>What we know, why it matters, and what you could do instead.</p>
        </div>
        <div className="segmented-control">
          {[
            { id: "all", label: "All insights" },
            { id: "cautions", label: "Cautions" },
            { id: "matches", label: "Best matches" },
          ].map(v => (
            <button
              className={view === v.id ? "active" : ""}
              key={v.id}
              onClick={() => setView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="intelligence-list">
        {visible.length ? (
          visible.map(({ destination: d, result }) => {
            const alternative = destinations.find(
              a => a.id === d.alternativeId && !isClosed(a, preferences.date)
            );
            return (
              <article className="intelligence-card" key={d.id}>
                <div className="intel-card-main">
                  <div className="intel-place-image">
                    {d.image && <img src={d.image} alt={d.name} />}
                    <CategoryBadge category={result.category} />
                  </div>
                  <div className="intel-place-body">
                    <div className="intel-title">
                      <div>
                        <span className="eyebrow">{d.area}</span>
                        <h2>{d.name}</h2>
                      </div>
                      <button
                        className="score-button"
                        onClick={() => onInspect(d)}
                        aria-label={`Explain score for ${d.name}`}
                      >
                        <ScoreRing score={result.score} small />
                      </button>
                    </div>
                    <p>
                      {result.category === "Budget Caution"
                        ? d.variableCosts
                          ? "The district is free to explore, but food, drinks and entertainment depend on the venue. Compare prices before ordering. Do not generalise the supplied Temple Bar Pub feedback to every business in the district."
                          : `At ${money(d.admission)} ${d.priceType === "from" ? "or more" : ""}, admission may leave too little of your ${money(preferences.budget)} total budget for food and travel. That’s a budget mismatch, not a judgement on quality.`
                        : result.category === "Hidden Gem Candidate"
                          ? "A candidate for a quieter-feeling discovery, selected from your interests and the destination’s nature and photography appeal. “Hidden gem” is our editorial suggestion, not a verified measure of crowds."
                          : result.category === "Poor Personal Match"
                            ? "This place has little overlap with your selected interests. It may still be worthwhile if you want to try something different."
                            : result.category === "Temporarily Closed"
                              ? "The dataset or selected date indicates closure. This destination is excluded from automatic itineraries."
                              : "This place has useful overlap with your preferences. Your score accounts only for factors with available evidence; check the breakdown to see what’s missing."}
                    </p>
                    {d.reviewNote && (
                      <p className="review-scope-note">{d.reviewNote}</p>
                    )}
                    <div className="intel-cautions">
                      {d.cautions.slice(0, 2).map(c => (
                        <p key={c}>
                          <Info size={14} />
                          {c}
                        </p>
                      ))}
                    </div>
                    <button className="text-link" onClick={() => onInspect(d)}>
                      Understand my score & see all cautions
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
                {d.expectation && d.reality && d.sources.length > 0 && (
                  <div className="expectation-grid">
                    <div>
                      <small>EXPECTATION</small>
                      <p>{d.expectation}</p>
                    </div>
                    <div>
                      <small>REALITY · OFFICIAL SOURCE</small>
                      <p>{d.reality}</p>
                    </div>
                  </div>
                )}
                {alternative && (
                  <div className="intel-alternative">
                    <div className="alternative-icon">
                      <Leaf size={18} />
                    </div>
                    <div>
                      <small>
                        {d.environment === "outdoor"
                          ? "WHEN THE WEATHER TURNS"
                          : "AN ALTERNATIVE TO CONSIDER"}
                      </small>
                      <button onClick={() => onInspect(alternative)}>
                        {alternative.name}
                        <ChevronRight size={15} />
                      </button>
                      <p>
                        {alternative.admission === 0
                          ? "Free general entry"
                          : alternative.admission === null
                            ? "Admission unavailable"
                            : `Admission ${money(alternative.admission)}`}{" "}
                        · {alternative.environment}. A different experience with
                        a different trade-off.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addDestination(alternative)}
                    >
                      Add alternative
                      <ArrowRight size={14} />
                    </Button>
                  </div>
                )}
                <SourceLinks destination={d} />
              </article>
            );
          })
        ) : (
          <EmptyState
            icon={<ShieldCheck size={26} />}
            title="No insights in this view."
            description="Try another filter or adjust your preferences. We only show cautions supported by the dataset."
          />
        )}
      </div>
      <details className="category-legend">
        <summary>
          <Info size={15} />
          What our recommendation labels mean
          <ChevronRight size={14} />
        </summary>
        <div>
          <div className="legend-tags">
            {categories.map(c => (
              <CategoryBadge key={c} category={c} />
            ))}
          </div>
          <p>
            Labels are evaluated in this order: closure, insufficient operating
            evidence, budget, booking, crowding, poor fit, hidden-gem candidate,
            then high match or worth visiting. Additional cautions remain
            visible even when the primary label differs. No crowding or
            review-sentiment values are available in the starter dataset.
          </p>
        </div>
      </details>
    </>
  );
}
