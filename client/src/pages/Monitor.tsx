import { Link } from "wouter";
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CloudRain,
  CloudSun,
  ExternalLink,
  Info,
  RefreshCw,
  ShieldCheck,
  Umbrella,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageIntro } from "@/components/travel/Common";
import { useTravel } from "@/features/travel/TravelContext";
import { formatDate, isClosed, weatherFor } from "@/features/travel/engine";
import { weatherLabel } from "@/features/travel/weather";
import type { Destination } from "@/features/travel/types";
export default function Monitor({
  onInspect,
}: {
  onInspect: (d: Destination) => void;
}) {
  const {
    preferences,
    trip,
    weather,
    weatherLoading,
    weatherError,
    check,
    checking,
    checkConditions,
    destinations,
  } = useTravel();
  const date = trip?.days[0]?.date ?? preferences.date;
  const forecast = weatherFor(weather, date);
  const alternatives = destinations.filter(
    d =>
      d.city === preferences.city &&
      d.environment === "indoor" &&
      !isClosed(d, date)
  );
  const staleCheck =
    check &&
    (check.tripId !== (trip?.id ?? null) || check.city !== preferences.city);
  return (
    <>
      <PageIntro
        eyebrow="A HEADS-UP, NOT A GUESS."
        title="Stay one step ahead."
        description="Check the forecast. Spot the trade-offs. Keep your day on track."
      >
        <Button
          onClick={() => void checkConditions()}
          disabled={checking || weatherLoading}
        >
          <RefreshCw size={16} className={checking ? "spin" : ""} />
          {checking ? "Checking your trip…" : "Check Trip Conditions"}
        </Button>
      </PageIntro>
      <div className="monitor-mode">
        <span className="tag teal">
          <BellRing size={12} />
          Manual monitoring
        </span>
        <p>
          Checks run when you click. There is no background schedule,
          notification service or fabricated automation history.
        </p>
      </div>
      <div className="monitor-overview">
        <section className="weather-feature">
          <div className="weather-feature-top">
            <span className="eyebrow">
              {preferences.city.toUpperCase()} · {formatDate(date)}
            </span>
            <span className={`tag ${forecast ? "green" : "neutral"}`}>
              {forecast ? "Live forecast" : "Forecast unavailable"}
            </span>
          </div>
          <div className="weather-feature-main">
            <CloudSun size={74} strokeWidth={1.25} />
            <div>
              <strong>{forecast ? `${Math.round(forecast.max)}°` : "—"}</strong>
              <span>
                {forecast
                  ? weatherLabel(forecast.code)
                  : weatherLoading
                    ? "Checking Open-Meteo…"
                    : "No forecast for this date"}
              </span>
            </div>
          </div>
          <div className="weather-metrics">
            <span>
              <CloudRain size={17} />
              <strong>{forecast ? `${forecast.rainProbability}%` : "—"}</strong>
              <small>Rain probability</small>
            </span>
            <span>
              <Umbrella size={17} />
              <strong>{forecast ? `${forecast.precipitation} mm` : "—"}</strong>
              <small>Precipitation</small>
            </span>
            <span>
              <CloudSun size={17} />
              <strong>
                {forecast
                  ? `${Math.round(forecast.min)}° / ${Math.round(forecast.max)}°`
                  : "—"}
              </strong>
              <small>Low / high</small>
            </span>
          </div>
          <p>
            City-level forecast ·{" "}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open-Meteo
              <ExternalLink size={11} />
            </a>
            {weather &&
              ` · Retrieved ${new Date(weather.checkedAt).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })}`}
          </p>
        </section>
        <section className="check-summary">
          <div className="panel-heading">
            <span className="panel-icon">
              <ShieldCheck size={20} />
            </span>
            <h3>Your trip health check</h3>
          </div>
          <div className="check-status-icon">
            <CheckCircle2 size={36} />
          </div>
          <h3>
            {check ? "A real check. A clear record." : "Ready when you are."}
          </h3>
          <p>
            {trip
              ? `Monitoring ${trip.name}, starting ${formatDate(date)}.`
              : "Generate or open an itinerary to identify affected activities. You can check the city forecast without a saved trip."}
          </p>
          <div className="last-check">
            <Clock3 size={15} />
            <span>
              Last successful check
              <strong>
                {check
                  ? new Date(check.checkedAt).toLocaleString("en-IE")
                  : "Not checked yet"}
              </strong>
            </span>
          </div>
          {staleCheck && (
            <p className="footnote amber-text">
              The last check belongs to a different trip or city. Run a new
              check for the current draft.
            </p>
          )}
          <Button
            variant="outline"
            onClick={() => void checkConditions()}
            disabled={checking || weatherLoading}
          >
            {checking ? "Checking…" : "Check now"}
            <ArrowRight size={15} />
          </Button>
        </section>
      </div>
      {weatherError && (
        <div className="info-box amber" role="alert">
          <Info size={17} />
          <p>
            <strong>Weather is temporarily unavailable.</strong> {weatherError}{" "}
            Your itinerary and simulator still work; unavailable weather is
            excluded from scoring.
          </p>
        </div>
      )}
      {!forecast && !weatherLoading && !weatherError && (
        <div className="info-box">
          <CalendarDays size={17} />
          <p>
            The trip date is outside the available forecast window, or a
            complete forecast has not been returned. Open-Meteo normally
            provides up to 16 days. No weather conditions are assumed.
          </p>
        </div>
      )}
      {weather && (
        <section className="forecast-section">
          <div className="section-header">
            <div>
              <h2>The days ahead.</h2>
              <p>Upcoming city forecasts, not a promise of perfect skies.</p>
            </div>
          </div>
          <div className="forecast-grid">
            {weather.days.slice(0, 7).map(d => (
              <div
                className={`forecast-day ${d.date === date ? "selected" : ""}`}
                key={d.date}
              >
                <strong>
                  {new Date(`${d.date}T12:00:00`).toLocaleDateString("en-IE", {
                    weekday: "short",
                  })}
                </strong>
                <small>
                  {new Date(`${d.date}T12:00:00`).toLocaleDateString("en-IE", {
                    day: "numeric",
                    month: "short",
                  })}
                </small>
                {d.rainProbability >= 60 ? (
                  <CloudRain size={27} />
                ) : (
                  <CloudSun size={27} />
                )}
                <span>
                  {Math.round(d.max)}° <small>{Math.round(d.min)}°</small>
                </span>
                <p>
                  <CloudRain size={11} />
                  {d.rainProbability}%
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="section-header">
        <div>
          <h2>What changed?</h2>
          <p>Results from your last successful manual check.</p>
        </div>
        {check && (
          <span className="tag neutral">
            {staleCheck ? "Previous trip check" : "Actual check result"}
          </span>
        )}
      </div>
      {check ? (
        <section className="detected-changes">
          {check.messages.map((m, i) => (
            <div key={`${m}-${i}`}>
              <span
                className={`change-icon ${check.affectedIds.length ? "amber" : "green"}`}
              >
                {check.affectedIds.length ? (
                  <Info size={18} />
                ) : (
                  <CheckCircle2 size={18} />
                )}
              </span>
              <p>{m}</p>
            </div>
          ))}
          <p className="footnote">
            This checks live weather against the loaded destination data. It
            does not scrape closure announcements, verify ticket availability or
            automatically change your saved trip.
          </p>
        </section>
      ) : (
        <EmptyState
          icon={<BellRing size={26} />}
          title="No check history. No made-up updates."
          description="Click Check Trip Conditions to retrieve live weather and see which itinerary stops could be affected."
        />
      )}
      <section className="indoor-backups">
        <div className="section-header">
          <div>
            <h2>Keep a rainy-day idea in your pocket.</h2>
            <p>Indoor alternatives from the same sourced dataset.</p>
          </div>
          <Link href="/planner" className="text-link">
            Try the rain simulator
            <ArrowRight size={15} />
          </Link>
        </div>
        <div className="backup-grid">
          {alternatives.map(d => (
            <button
              className="backup-card"
              key={d.id}
              onClick={() => onInspect(d)}
            >
              {d.image && <img src={d.image} alt="" />}
              <div>
                <span className="tag teal">
                  <Umbrella size={11} />
                  Indoor alternative
                </span>
                <h3>{d.name}</h3>
                <p>
                  {d.admission === 0
                    ? "Free permanent collection"
                    : d.admission === null
                      ? "Admission unavailable"
                      : `From €${d.admission} · booking advised`}
                </p>
              </div>
              <ArrowRight size={19} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
