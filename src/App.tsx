import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getVersion } from "@tauri-apps/api/app";
import { Shell } from "./components/layout/Shell";
import { mcpStatus, scpStatus, type McpStatus, type ScpStatus } from "./lib/api";
import type { PageId } from "./lib/navigation";
import { OverviewPage } from "./pages/Overview";
import { PeersPage } from "./pages/Peers";
import { ScuPage } from "./pages/Scu";
import { ActivityPage } from "./pages/Activity";
import { StorePage } from "./pages/Store";
import { InspectPage } from "./pages/Inspect";
import { WorklistPage } from "./pages/Worklist";
import { McpPage } from "./pages/Mcp";
import { CommandLinePage } from "./pages/CommandLine";
import { SettingsPage } from "./pages/Settings";
import { AboutPage } from "./pages/About";

function App() {
  const [currentPage, setCurrentPage] = useState<PageId>("overview");
  const [pingResult, setPingResult] = useState<string>("…");
  const [version, setVersion] = useState<string | null>(null);
  const [scp, setScp] = useState<ScpStatus | null>(null);
  const [mcp, setMcp] = useState<McpStatus | null>(null);

  const refreshTelemetry = useCallback(() => {
    scpStatus()
      .then(setScp)
      .catch(() => setScp(null));
    mcpStatus()
      .then(setMcp)
      .catch(() => setMcp(null));
  }, []);

  useEffect(() => {
    invoke<string>("ping")
      .then((result) => setPingResult(result))
      .catch((err) => setPingResult(`err: ${String(err)}`));
    getVersion()
      .then(setVersion)
      .catch(() => setVersion(null));
  }, []);

  useEffect(() => {
    refreshTelemetry();
  }, [currentPage, refreshTelemetry]);

  return (
    <Shell
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      version={version}
      pingResult={pingResult}
      scp={scp}
      mcp={mcp}
    >
      {currentPage === "overview" && <OverviewPage onNavigate={setCurrentPage} />}
      {currentPage === "peers" && <PeersPage />}
      {currentPage === "scu" && <ScuPage />}
      {currentPage === "activity" && <ActivityPage />}
      {currentPage === "store" && <StorePage />}
      {currentPage === "inspect" && <InspectPage />}
      {currentPage === "worklist" && <WorklistPage />}
      {currentPage === "mcp" && <McpPage onConfigSaved={refreshTelemetry} />}
      {currentPage === "cli" && <CommandLinePage />}
      {currentPage === "settings" && <SettingsPage onConfigSaved={refreshTelemetry} />}
      {currentPage === "about" && <AboutPage />}
    </Shell>
  );
}

export default App;
