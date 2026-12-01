import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Compass,
  Euro,
  Globe2,
  Info,
  Leaf,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Umbrella,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import DestinationCard from "@/components/travel/DestinationCard";
import { EmptyState, PageIntro } from "@/components/travel/Common";
import { useTravel } from "@/features/travel/TravelContext";
import {
  demoPreferences,
  formatDate,
  generateTrip,
  money,
  scoreDestination,
  isClosed,
} from "@/features/travel/engine";
import type { Destination } from "@/features/travel/types";

export default function Discover({
  onPreferences,
  onInspect,
  onData,
}: {
  onPreferences: () => void;
  onInspect: (d: Destination) => void;
  onData: () => void;
}) {
  const {
    preferences,
    setPreferences,
    destinations,
    weather,
    savedIds,
    setTrip,
  } = useTravel();
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("match");
  const [environment, setEnvironment] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const cityDestinations = destinations.filter(
    d => d.city === preferences.city
  );
  const visible = useMemo(
    () =>
      cityDestinations
        .filter(d => {
          const matchesSearch = `${d.name} ${d.area} ${d.description}`
            .toLowerCase()
            .includes(search.toLowerCase());
          return (
            matchesSearch &&
            (categoryFilter === "all" ||
              scoreDestination(d, preferences, weather).category ===
                categoryFilter) &&
            (environment === "all" || d.environment === environment) &&
            (filter === "all" ||
              (filter === "free" && d.admission === 0) ||
              (filter === "nature" && d.interests.includes("nature")) ||
              (filter === "indoor" && d.environment === "indoor") ||
              (filter === "hidden" && d.hiddenCandidate) ||
              (filter === "saved" && savedIds.includes(d.id)) ||
              (filter === "cautions" &&
                /Caution|Closed/.test(
                  scoreDestination(d, preferences, weather).category
                )))
          );
        })
        .sort(
          (a, b) =>
            Number(isClosed(a, preferences.date)) -
              Number(isClosed(b, preferences.date)) ||
            (sort === "price"
              ? (a.admission ?? Infinity) - (b.admission ?? Infinity)
              : sort === "duration"
                ? (a.durationMinutes ?? Infinity) -
                  (b.durationMinutes ?? Infinity)
                : sort === "name"
                  ? a.name.localeCompare(b.name)
                  : (scoreDestination(b, preferences, weather).score ?? -1) -
                    (scoreDestination(a, preferences, weather).score ?? -1))
        ),
    [
      cityDestinations,
      search,
      environment,
      filter,
      savedIds,
      sort,
      preferences,
      weather,
      categoryFilter,
    ]
  );
  function loadDemo() {
    const p = demoPreferences();
    setPreferences(p);
    const trip = generateTrip(destinations, p, null);
    trip.name = "Dublin · €30 demo baseline";
    trip.warnings = [
      ...trip.warnings,
      "Demonstration baseline: live weather is deliberately excluded. Use the clearly labelled heavy-rain simulation to compare indoor alternatives.",
    ];
    setTrip(trip);
    navigate("/planner");
  }
  const filters = [
    { id: "all", label: "All discoveries" },
    { id: "nature", label: "Nature & outdoors", icon: Leaf },
    { id: "hidden", label: "Hidden gems", icon: Sparkles },
    { id: "free", label: "Free to explore", icon: Euro },
    { id: "indoor", label: "Rainy-day picks", icon: Umbrella },
  ];
  return (
    <>
      <PageIntro
        eyebrow="GO CURIOUS. TRAVEL INFORMED."
        title={`Your kind of ${preferences.city}.`}
        description="Find what’s worth your time. And what’s better left off your list."
      >
        <Button variant="outline" className="demo-button" onClick={loadDemo}>
          <Sparkles size={15} />
          Try the €30 demo
          <ArrowRight size={14} />
        </Button>
      </PageIntro>
      <section className="discovery-hero">
        <div className="hero-photo">
          <img
            src="/images/dublin.jpg"
            alt="Dublin's River Liffey and Ha'penny Bridge at sunset"
          />
          <div className="hero-shade" />
          <div className="hero-content">
            <span className="hero-city">
              <MapPin size={13} />
              {preferences.city}, Ireland<span>THE CITY EDIT</span>
            </span>
            <div>
              <span className="hero-eyebrow">BEYOND THE OBVIOUS</span>
              <h2>
                A different lens.
                <br />A better adventure.
              </h2>
              <p>
                Iconic places. Quiet discoveries.
                <br />A city that feels a little more like you.
              </p>
            </div>
          </div>
        </div>
        <div className="hero-intel">
          <span className="hero-intel-icon">
            <Compass size={27} />
          </span>
          <span className="hero-intel-eyebrow">
            A LITTLE LOCAL INTELLIGENCE
          </span>
          <h3>
            More than a list.
            <br />A reason to go.
          </h3>
          <p>
            Personal fit, honest cautions and better alternatives. Because your
            trip deserves more than the usual top ten.
          </p>
          <Link href="/intelligence">
            Meet your travel intelligence
            <ArrowUpRightIcon />
          </Link>
          <div className="hero-trust">
            <ShieldCheck size={13} />
            Real sources. Clear explanations.
          </div>
        </div>
      </section>
      <div className="preference-strip">
        <button onClick={onPreferences}>
          <span className="preference-icon">
            <MapPin size={18} />
          </span>
          <span>
            <small>EXPLORING</small>
            <strong>{preferences.city}, Ireland</strong>
          </span>
          <ChevronDown size={14} />
        </button>
        <button onClick={onPreferences}>
          <span className="preference-icon">
            <CalendarDays size={18} />
          </span>
          <span>
            <small>YOUR TRIP</small>
            <strong>
              {formatDate(preferences.date)}
              <span className="muted">
                {" "}
                · {preferences.days} {preferences.days === 1 ? "day" : "days"}
              </span>
            </strong>
          </span>
          <ChevronDown size={14} />
        </button>
        <button onClick={onPreferences}>
          <span className="preference-icon">
            <Wallet size={18} />
          </span>
          <span>
            <small>TOTAL BUDGET</small>
            <strong>
              {money(preferences.budget)}
              <span className="muted"> / person</span>
            </strong>
          </span>
          <ChevronDown size={14} />
        </button>
        <button onClick={onPreferences}>
          <span className="preference-icon">
            <SlidersHorizontal size={18} />
          </span>
          <span>
            <small>PERSONALISED FOR YOU</small>
            <strong>
              {preferences.interests.length} interests
              <span className="muted"> · {preferences.pace}</span>
            </strong>
          </span>
          <ChevronDown size={14} />
        </button>
      </div>
      <div className="section-header">
        <div>
          <h2>A few places. The right ones.</h2>
          <p>
            Ranked for your interests, your budget and your way of travelling.
          </p>
        </div>
        <span className="source-count">
          <span className="live-dot" />
          {cityDestinations.length} source-linked places
        </span>
      </div>
      <div className="discover-toolbar">
        <div className="filter-tabs">
          {filters.map(f => (
            <button
              className={filter === f.id ? "active" : ""}
              key={f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.icon && <f.icon size={13} />} {f.label}
              {f.id === "all" && <span>{cityDestinations.length}</span>}
            </button>
          ))}
        </div>
        <button
          className={`filter-button ${showFilters ? "selected" : ""}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal size={14} />
          Filters{environment !== "all" && <span className="active-dot" />}
        </button>
      </div>
      <div className="search-sort-row">
        <div className="search-field">
          <Search size={16} />
          <input
            aria-label="Search destinations"
            placeholder="Find a place, a neighbourhood, a little inspiration..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="icon-btn"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              <X size={14} />
            </button>
          )}
        </div>
        <label className="sort-control">
          Sort by:
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="match">Best personal match</option>
            <option value="price">Lowest admission</option>
            <option value="duration">Shortest visit</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>
      {showFilters && (
        <div className="expanded-filters">
          <label>
            Environment
            <select
              value={environment}
              onChange={e => setEnvironment(e.target.value)}
            >
              <option value="all">Indoor & outdoor</option>
              <option value="indoor">Indoor only</option>
              <option value="outdoor">Outdoor only</option>
              <option value="mixed">Mixed environment</option>
            </select>
          </label>
          <label>
            Collections
            <select value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">All discoveries</option>
              <option value="saved">Saved places</option>
              <option value="cautions">Travel cautions</option>
              <option value="free">Free general admission</option>
              <option value="hidden">Hidden-gem candidates</option>
              <option value="nature">Nature & outdoors</option>
              <option value="indoor">Rainy-day picks</option>
            </select>
          </label>
          <label>
            Recommendation
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {[
                "Highly Recommended",
                "Hidden Gem Candidate",
                "Worth Visiting",
                "Budget Caution",
                "Booking Caution",
                "Crowding Caution",
                "Temporarily Closed",
                "Poor Personal Match",
                "Insufficient Evidence",
              ].map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button
            className="text-link"
            onClick={() => {
              setSearch("");
              setFilter("all");
              setEnvironment("all");
              setSort("match");
              setCategoryFilter("all");
            }}
          >
            Reset all filters
            <X size={13} />
          </button>
        </div>
      )}
      {visible.length ? (
        <div className="destination-grid">
          {visible.slice(0, showAll ? visible.length : 6).map(d => (
            <DestinationCard key={d.id} destination={d} onInspect={onInspect} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Search size={27} />}
          title="A different search might do it."
          description="No places match these filters in the current dataset. Try a broader search or import more destinations."
        >
          <Button
            variant="outline"
            onClick={() => {
              setSearch("");
              setFilter("all");
              setEnvironment("all");
            }}
          >
            Clear filters
          </Button>
        </EmptyState>
      )}
      {visible.length > 6 && (
        <div className="show-more-row">
          <span>
            Showing {showAll ? visible.length : 6} of {visible.length} places
          </span>
          <button onClick={() => setShowAll(!showAll)}>
            {showAll
              ? "Show fewer discoveries"
              : `Explore all ${visible.length} places`}
            <ChevronDown size={14} />
          </button>
        </div>
      )}
      <div className="discovery-bottom">
        <div className="score-explainer">
          <div className="explainer-icon">
            <Sparkles size={21} />
          </div>
          <div>
            <strong>That little number? It’s all about you.</strong>
            <p>
              Your suitability score blends interests, budget and available
              evidence. Not popularity. Not a paid placement.
            </p>
          </div>
          <button
            className="text-link"
            onClick={() => {
              if (visible[0]) onInspect(visible[0]);
              else onData();
            }}
          >
            See how it works
            <ArrowRight size={14} />
          </button>
        </div>
        <div className="starter-note">
          <Info size={14} />
          <p>
            Your supplied 15-place Dublin dataset is integrated. Pre-researched
            facts, independent source checks and estimates are labelled
            separately. Reported closures are excluded from itineraries; missing
            costs are never treated as free.
          </p>
          <button onClick={onData}>
            Data & import
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
      <section className="planner-callout">
        <div>
          <span className="eyebrow">LESS PLANNING. MORE GOING.</span>
          <h3>
            Found your places?
            <br />
            Let’s make a day of it.
          </h3>
          <p>
            Build a plan that fits. Then see what happens when life doesn’t.
          </p>
        </div>
        <Link href="/planner" className="button-link">
          Build my itinerary
          <ArrowRight size={16} />
        </Link>
        <div className="callout-lines" aria-hidden="true">
          <Compass size={160} />
        </div>
      </section>
    </>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={15} style={{ transform: "rotate(-35deg)" }} />;
}
