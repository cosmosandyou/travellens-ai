import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { Router } from "wouter";
import App from "../App";
function render(path: string) {
  return renderToString(
    <Router ssrPath={path}>
      <App />
    </Router>
  );
}
describe("Five-section application renders without browser setup", () => {
  it("renders Discover with supplied places and functional control markup", () => {
    const html = render("/");
    expect(html).toContain("Your kind of Dublin.");
    expect(html).toContain("Search destinations");
    expect(html).toContain("Try the €30 demo");
    expect(html).toContain("Explore all 15 places");
    expect(html).toContain("Malahide Beach");
    expect(html).not.toContain("referenced JSON wasn’t attached");
  });
  it("renders Intelligence with scoped reviews, closure warnings and source anchors", () => {
    const html = render("/intelligence");
    expect(html).toContain("A little knowledge goes a long way.");
    expect(html).toContain("specific pub, not the whole Temple Bar District");
    expect(html).toContain("Temporarily Closed");
    expect(html).toContain("https://www.visitdublin.com/dublin-castle");
    expect(html).toContain("Pre-researched dataset dated");
  });
  it("renders Planner and its generation controls", () => {
    const html = render("/planner");
    expect(html).toContain("Generate my itinerary");
    expect(html).toContain("Build my Dublin day");
    expect(html).toContain("No account setup");
  });
  it("renders manual monitoring with no fictional check history", () => {
    const html = render("/monitor");
    expect(html).toContain("Check Trip Conditions");
    expect(html).toContain("Not checked yet");
    expect(html).toContain("Manual monitoring");
    expect(html).toContain("No check history. No made-up updates.");
  });
  it("renders Saved Trips with local-storage and export disclosures", () => {
    const html = render("/saved");
    expect(html).toContain("Good ideas, kept close.");
    expect(html).toContain("Export all trips");
    expect(html).toContain("do not sync across devices");
  });
});
