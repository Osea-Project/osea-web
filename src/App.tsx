import { useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Info, Play, Plus, RefreshCw, Search, Square, X } from "lucide-react";
import logo from "./assets/osea-logo.svg";
import {
  demoVirtualMachines,
  type VirtualMachineStatus,
} from "./data/virtual-machines";

type StatusFilter = "all" | VirtualMachineStatus;
type UsageLevel = "normal" | "medium" | "high";

const NOTICE_DURATION_MS = 3500;
const HIGH_USAGE_PERCENT = 80;
const MEDIUM_USAGE_PERCENT = 60;

const statusLabels: Record<VirtualMachineStatus, string> = {
  running: "En cours d’exécution",
  stopped: "Arrêtée",
  unknown: "Inconnue",
};

// Sections not built yet stay visible but inert, so the navigation shows the roadmap.
const navigation = [
  { label: "Machines virtuelles", active: true },
  { label: "Environnements", active: false },
  { label: "Journal d’audit", active: false },
];

function App() {
  const [machines, setMachines] = useState(demoVirtualMachines);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [isInfoVisible, setIsInfoVisible] = useState(true);
  const noticeTimeoutRef = useRef<number | undefined>(undefined);

  const visibleMachines = useMemo(() => {
    const query = search.trim().toLowerCase();
    return machines.filter(
      (machine) =>
        (machine.name.toLowerCase().includes(query) ||
          machine.id.toLowerCase().includes(query)) &&
        (statusFilter === "all" || machine.status === statusFilter),
    );
  }, [machines, search, statusFilter]);

  const countByStatus = (status: VirtualMachineStatus) =>
    machines.filter((machine) => machine.status === status).length;
  // Only visible machines count as selected: a VM hidden by the filter keeps its
  // selection but is ignored by the actions until it is shown again.
  const selected = visibleMachines.filter((machine) => selectedIds.includes(machine.id));
  const canStart = selected.some((machine) => machine.status === "stopped");
  const canStop = selected.some((machine) => machine.status === "running");
  const allVisibleSelected =
    visibleMachines.length > 0 &&
    visibleMachines.every((machine) => selectedIds.includes(machine.id));

  function show(message: string) {
    // Clear the previous timer, otherwise it closes the new notice too early.
    window.clearTimeout(noticeTimeoutRef.current);
    setNotice(message);
    noticeTimeoutRef.current = window.setTimeout(() => setNotice(""), NOTICE_DURATION_MS);
  }

  function applyPower(from: VirtualMachineStatus, to: VirtualMachineStatus) {
    const targets = selected.filter((machine) => machine.status === from);
    setMachines((current) =>
      current.map((machine) =>
        targets.some((target) => target.id === machine.id)
          ? { ...machine, status: to }
          : machine,
      ),
    );
    show(
      `${targets.length} machine(s) ${to === "running" ? "démarrée(s)" : "arrêtée(s)"} (simulation).`,
    );
  }

  function toggleAllVisible() {
    const visibleIds = visibleMachines.map((machine) => machine.id);
    setSelectedIds((current) =>
      allVisibleSelected
        ? current.filter((id) => !visibleIds.includes(id))
        : [...new Set([...current, ...visibleIds])],
    );
  }

  function toggleOne(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="sidebar-brand" href="#top" aria-label="Osea">
          <img src={logo} alt="" width={30} height={30} />
          <span>Osea</span>
        </a>
        <nav aria-label="Navigation principale">
          {navigation.map((item) => (
            <a
              key={item.label}
              href="#top"
              className={item.active ? "nav-link active" : "nav-link"}
              aria-current={item.active ? "page" : undefined}
              aria-disabled={!item.active}
              onClick={(event) => {
                event.preventDefault();
                if (!item.active) show("Cette section n’est pas encore disponible.");
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">Osea v0.1 · démonstration</div>
      </aside>

      <div className="main" id="top">
        <header className="topbar">
          <nav className="breadcrumb" aria-label="Fil d’Ariane">
            <span>Accueil</span>
            <ChevronRight size={12} />
            <span>Environnement local</span>
            <ChevronRight size={12} />
            <strong>Machines virtuelles</strong>
          </nav>
          <div className="avatar" aria-label="Profil de démonstration">
            OA
          </div>
        </header>

        <main className="content">
          <h1>Machines virtuelles</h1>

          {isInfoVisible && (
            <div className="message-bar" role="note">
              <Info size={15} />
              <span>
                Données fictives : démarrer ou arrêter une machine ne touche aucun
                hyperviseur.
              </span>
              <button aria-label="Fermer le message" onClick={() => setIsInfoVisible(false)}>
                <X size={14} />
              </button>
            </div>
          )}

          <div className="stats" aria-label="Résumé de l’inventaire">
            <Stat label="Total" value={machines.length} />
            <Stat label="En cours d’exécution" value={countByStatus("running")} tone="running" />
            <Stat label="Arrêtées" value={countByStatus("stopped")} tone="stopped" />
            <Stat label="Inconnues" value={countByStatus("unknown")} tone="unknown" />
          </div>

          <div className="panel">
            <div className="command-bar" role="toolbar" aria-label="Actions">
              <button
                onClick={() =>
                  show("La création de VM arrivera avec l’API du serveur Osea.")
                }
              >
                <Plus size={15} /> Créer
              </button>
              <span className="divider" />
              <button disabled={!canStart} onClick={() => applyPower("stopped", "running")}>
                <Play size={14} /> Démarrer
              </button>
              <button disabled={!canStop} onClick={() => applyPower("running", "stopped")}>
                <Square size={13} /> Arrêter
              </button>
              <span className="divider" />
              <button onClick={() => show("Inventaire actualisé.")}>
                <RefreshCw size={14} /> Actualiser
              </button>
              {selected.length > 0 && (
                <span className="selection-count">{selected.length} sélectionnée(s)</span>
              )}
            </div>

            <div className="filters">
              <label className="search">
                <Search size={14} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Filtrer par nom ou identifiant"
                  aria-label="Filtrer les machines"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                aria-label="Filtrer par état"
              >
                <option value="all">État : tous</option>
                <option value="running">État : en cours d’exécution</option>
                <option value="stopped">État : arrêtée</option>
                <option value="unknown">État : inconnue</option>
              </select>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th className="check">
                      <input
                        type="checkbox"
                        aria-label="Tout sélectionner"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                      />
                    </th>
                    <th>Nom</th>
                    <th>État</th>
                    <th className="num">vCPU</th>
                    <th className="num">Mémoire</th>
                    <th className="num">Disque</th>
                    <th>Utilisation CPU</th>
                    <th>Utilisation RAM</th>
                    <th>Utilisation disque</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMachines.map((machine) => (
                    <tr
                      key={machine.id}
                      className={selectedIds.includes(machine.id) ? "selected" : undefined}
                    >
                      <td className="check">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner ${machine.name}`}
                          checked={selectedIds.includes(machine.id)}
                          onChange={() => toggleOne(machine.id)}
                        />
                      </td>
                      <td>
                        <div className="name">{machine.name}</div>
                        <div className="id">{machine.id}</div>
                      </td>
                      <td>
                        <span className={`status ${machine.status}`}>
                          <i /> {statusLabels[machine.status]}
                        </span>
                      </td>
                      <td className="num">{machine.cpuCores}</td>
                      <td className="num">{machine.memoryGiB} Go</td>
                      <td className="num">{machine.diskGiB} Go</td>
                      <Meter
                        label="Utilisation CPU"
                        value={machine.status === "running" ? machine.cpuUsagePercent : null}
                      />
                      <Meter
                        label="Utilisation RAM"
                        value={machine.status === "running" ? machine.memoryUsagePercent : null}
                      />
                      <Meter
                        label="Utilisation disque"
                        value={machine.status === "running" ? machine.diskUsagePercent : null}
                      />
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleMachines.length === 0 && (
                <p className="empty">Aucune machine ne correspond à ce filtre.</p>
              )}
            </div>

            <div className="table-footer">
              {visibleMachines.length} sur {machines.length} machines
            </div>
          </div>
        </main>
      </div>

      {notice && (
        <div className="toast" role="status">
          <Check size={14} /> {notice}
          <button aria-label="Fermer" onClick={() => setNotice("")}>
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">
        {tone && <i className={`dot ${tone}`} />}
        {label}
      </span>
      <strong>{value}</strong>
    </div>
  );
}

function getUsageLevel(value: number): UsageLevel {
  if (value >= HIGH_USAGE_PERCENT) return "high";
  if (value >= MEDIUM_USAGE_PERCENT) return "medium";
  return "normal";
}

function Meter({ value, label }: { value: number | null; label: string }) {
  if (value === null) {
    return <td className="meter-empty">—</td>;
  }
  const level = getUsageLevel(value);
  return (
    <td>
      <div
        className="meter"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <span className="track">
          <span className={`fill ${level}`} style={{ width: `${value}%` }} />
        </span>
        <span className="value">{value} %</span>
      </div>
    </td>
  );
}

export default App;
