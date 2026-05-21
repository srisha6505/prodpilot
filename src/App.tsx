import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type ProjectSummary = {
  name: string;
  path: string;
  last_activity: string;
  languages: string[];
  starred: boolean;
  git: { branch: string | null; dirty_count: number } | null;
};

export default function App() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke<ProjectSummary[]>("list_projects")
      .then(setProjects)
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <main
      style={{
        fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        background: "#1A1612",
        color: "#E8DDC8",
        minHeight: "100vh",
        padding: "24px",
      }}
    >
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "16px" }}>
        prodpilot
      </h1>
      <p style={{ color: "#847459", fontSize: "0.8125rem", marginBottom: "24px" }}>
        Backend smoke test. Real UI lands once design is approved.
      </p>

      {error && (
        <div
          style={{
            background: "#C26B4A1F",
            color: "#D9876A",
            padding: "12px",
            borderRadius: "8px",
          }}
        >
          {error}
        </div>
      )}

      {projects && (
        <div>
          <div style={{ color: "#B5A48B", marginBottom: "12px" }}>
            {projects.length} projects indexed
          </div>
          <ul style={{ listStyle: "none", padding: 0, fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.8125rem" }}>
            {projects.map((p) => (
              <li
                key={p.path}
                style={{
                  padding: "8px 0",
                  borderBottom: "1px solid #2F2823",
                }}
              >
                {p.starred ? "★ " : "  "}
                {p.name}
                <span style={{ color: "#847459", marginLeft: "12px" }}>
                  {p.languages.join(", ") || "—"}
                </span>
                {p.git && (
                  <span style={{ color: "#847459", marginLeft: "12px" }}>
                    {p.git.branch ?? "?"}{p.git.dirty_count > 0 && ` · ${p.git.dirty_count} dirty`}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
