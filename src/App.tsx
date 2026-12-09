import { useEffect, useState } from "react";
import { LandingPage } from "./components/LandingPage";
import { StudioApp } from "./components/StudioApp";
import { loadBrand, loadLicense } from "./lib/license";
import type { BrandKit, LicenseState, StudioTab } from "./types";

function getInitialRoute(): "landing" | "studio" {
  if (
    window.location.pathname.startsWith("/studio") ||
    window.location.hash.startsWith("#/studio")
  ) {
    return "studio";
  }
  return "landing";
}

export function App() {
  const [route, setRoute] = useState<"landing" | "studio">(getInitialRoute);
  const [studioTab, setStudioTab] = useState<StudioTab>("podcast");
  const [brand, setBrand] = useState<BrandKit>(loadBrand);
  const [license, setLicense] = useState<LicenseState>(loadLicense);
  const [openLicenseSignal, setOpenLicenseSignal] = useState(0);

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
    };
  }, []);

  const navigate = (next: "landing" | "studio", tab?: StudioTab) => {
    if (tab) setStudioTab(tab);
    setRoute(next);
    const targetPath = next === "studio" ? "/studio" : "/";
    try {
      window.history.pushState({}, "", targetPath);
    } catch {
      window.location.hash = next === "studio" ? "#/studio" : "#/";
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  if (route === "studio") {
    return (
      <StudioApp
        initialTab={studioTab}
        brand={brand}
        license={license}
        onBrandChange={setBrand}
        onLicenseChange={setLicense}
        onBackHome={() => navigate("landing")}
        openLicenseSignal={openLicenseSignal}
      />
    );
  }

  return (
    <LandingPage
      license={license}
      onOpenStudio={(tab) => navigate("studio", tab ?? "podcast")}
      onOpenLicenseModal={() => {
        navigate("studio", "podcast");
        setOpenLicenseSignal((n) => n + 1);
      }}
    />
  );
}
export default App;
