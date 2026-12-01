import { useState } from "react";
import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { TravelProvider } from "./features/travel/TravelContext";
import type { Destination } from "./features/travel/types";
import Shell from "./components/travel/Shell";
import {
  DatasetDialog,
  DestinationDetails,
  PreferencesDialog,
} from "./components/travel/Common";
import Discover from "./pages/Discover";
import Intelligence from "./pages/Intelligence";
import Planner from "./pages/Planner";
import Monitor from "./pages/Monitor";
import Saved from "./pages/Saved";
import SharedTrip from "./pages/SharedTrip";
import NotFound from "./pages/NotFound";

function TravelApp() {
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [selected, setSelected] = useState<Destination | null>(null);
  const onPreferences = () => setPreferencesOpen(true);
  const onData = () => setDataOpen(true);
  return (
    <Shell onPreferences={onPreferences} onData={onData}>
      <Switch>
        <Route path="/">
          <Discover
            onPreferences={onPreferences}
            onData={onData}
            onInspect={setSelected}
          />
        </Route>
        <Route path="/intelligence">
          <Intelligence onPreferences={onPreferences} onInspect={setSelected} />
        </Route>
        <Route path="/planner">
          <Planner onPreferences={onPreferences} onInspect={setSelected} />
        </Route>
        <Route path="/monitor">
          <Monitor onInspect={setSelected} />
        </Route>
        <Route path="/saved">
          <Saved onInspect={setSelected} />
        </Route>
        <Route path="/shared/:shareId">
          <SharedTrip />
        </Route>
        <Route component={NotFound} />
      </Switch>
      <PreferencesDialog
        open={preferencesOpen}
        onOpenChange={setPreferencesOpen}
      />
      <DatasetDialog open={dataOpen} onOpenChange={setDataOpen} />
      <DestinationDetails
        destination={selected}
        onClose={() => setSelected(null)}
      />
    </Shell>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <TravelProvider>
            <Toaster position="bottom-right" richColors />
            <TravelApp />
          </TravelProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
