import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowUpRight,
  BellRing,
  Bookmark,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Compass,
  Database,
  Github,
  Info,
  MapPin,
  Menu,
  RefreshCw,
  Route,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useTravel } from "@/features/travel/TravelContext";
import { weatherFor } from "@/features/travel/engine";
import { weatherLabel } from "@/features/travel/weather";
const nav = [
  { path: "/", label: "Discover", icon: Compass },
  { path: "/intelligence", label: "Travel Intelligence", icon: Sparkles },
  { path: "/planner", label: "Itinerary Planner", icon: Route },
  { path: "/monitor", label: "Trip Monitor", icon: BellRing },
  { path: "/saved", label: "Saved Trips", icon: Bookmark },
];
export default function Shell({
  children,
  onPreferences,
  onData,
}: {
  children: React.ReactNode;
  onPreferences: () => void;
  onData: () => void;
}) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    preferences,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    savedTrips,
    storageAvailable,
  } = useTravel();
  const forecast = weatherFor(weather, preferences.date);
  const current = nav.find(n => n.path === location)?.label ?? "Discover";
  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <Link href="/" className="brand" onClick={() => setMobileOpen(false)}>
          <img src="/logo.svg" alt="" />
          <div>
            TravelLens<span className="ai-label">AI</span>
            <small>KNOW BEFORE YOU GO</small>
          </div>
        </Link>
        <div className="workspace-label">YOUR TRAVEL COMPANION</div>
        <nav aria-label="Main navigation">
          {nav.map(({ path, label, icon: Icon }) => (
            <Link
              href={path}
              key={path}
              className={`nav-item ${location === path ? "active" : ""}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {path === "/saved" && savedTrips.length > 0 ? (
                <span className="nav-count">{savedTrips.length}</span>
              ) : location === path ? (
                <span className="active-dot" />
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="sidebar-insight">
          <div className="sparkle-box">
            <Sparkles size={21} />
          </div>
          <span className="mini-eyebrow">
            LESS TOURIST TRAP.
            <br />
            MORE YOU.
          </span>
          <p>The best places aren’t always the loudest ones.</p>
          <Link href="/intelligence">
            Find your better alternative <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={onPreferences}>
            <SlidersHorizontal size={18} />
            <span>Travel preferences</span>
          </button>
          <button className="nav-item" onClick={onData}>
            <ShieldCheck size={18} />
            <span>Our data & sources</span>
          </button>
          <div className="local-profile">
            <div className="profile-avatar">Y</div>
            <div>
              <strong>Your next adventure</strong>
              <small>No account. Just possibilities.</small>
            </div>
            <span className="local-dot" />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-btn mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span className="desktop-crumb">Your workspace</span>
            <ChevronRight size={13} className="desktop-crumb" />
            <strong>{current}</strong>
          </div>
          <div className="topbar-right">
            <span className="city-status">
              <MapPin size={14} />
              {preferences.city}, Ireland
            </span>
            <span className="topbar-divider" />
            <button
              className="weather-status"
              title={
                weatherError ??
                (forecast
                  ? "Live Open-Meteo forecast for your selected date. Click to refresh."
                  : "No forecast for the selected date. Click to retry.")
              }
              onClick={() => void refreshWeather()}
              disabled={weatherLoading}
            >
              {weatherLoading ? (
                <RefreshCw size={18} className="spin" />
              ) : (
                <CloudSun size={21} />
              )}
              <span>
                {weatherLoading
                  ? "Checking weather"
                  : forecast
                    ? `${Math.round(forecast.max)}°C`
                    : "Weather unavailable"}
              </span>
              {forecast && <span className="live-dot" />}
            </button>
            <button
              className="header-avatar"
              aria-label="Edit travel preferences"
              onClick={onPreferences}
            >
              Y
            </button>
          </div>
        </header>
        {!storageAvailable && (
          <div className="storage-alert" role="alert">
            <Info size={16} />
            Browser storage is unavailable. Your changes are temporary; export
            your trips before leaving.
          </div>
        )}
        <main className="main-content">{children}</main>
        <footer className="app-footer">
          <span>
            <img src="/logo.svg" alt="" />A little more informed. A lot more
            inspired.
          </span>
          <button onClick={onData}>
            <ShieldCheck size={13} />
            Transparent by design
          </button>
          <span>Made for the way you travel.</span>
        </footer>
      </div>
    </div>
  );
}
