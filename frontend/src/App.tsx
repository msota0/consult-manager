import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

type Effort = { prep: number; live: number; followup: number };

type FormData = {
  // Step 1
  date: string;            // yyyy-mm-dd
  startTime: string;       // HH:mm
  durationMin: number;
  consultant: string;
  // Step 2
  patronName: string;
  patronEmail: string;
  affiliation: string;
  department: string;
  channel: string;
  type: string;
  topics: string[];
  // Step 3
  summary: string;
  nextSteps: string;
  effort: Effort;
  consentToEmail: boolean;
  tags: string[];
};

const DEFAULTS: FormData = {
  date: new Date().toISOString().slice(0, 10),
  startTime: new Date().toTimeString().slice(0, 5),
  durationMin: 45,
  consultant: "",
  patronName: "",
  patronEmail: "",
  affiliation: "Graduate",
  department: "",
  channel: "In-Person",
  type: "One-on-One",
  topics: [],
  summary: "",
  nextSteps: "",
  effort: { prep: 0, live: 45, followup: 10 },
  consentToEmail: true,
  tags: [],
};

const TOPIC_PRESETS = [
  "Literature Review",
  "Citation & Referencing",
  "Data Cleaning",
  "Statistical Analysis",
  "Qualitative Methods",
  "R / Python",
  "Visualization",
  "GIS",
  "Survey Design",
  "Publishing/IR",
];

const AFFILIATIONS = ["Undergraduate", "Graduate", "Faculty", "Staff", "External", "Other"];
const CHANNELS = ["In-Person", "Zoom", "Email", "Phone"];
const TYPES = ["One-on-One", "Group", "Workshop Follow-up", "Office Hours"];

const LS_KEY = "consult-manager:draft";
const STEPS = ["Basics", "Session", "Outcomes", "Review"] as const;
type Step = typeof STEPS[number];

function minutesToHHMM(m: number) {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h}h ${mm}m`;
}

function toCSV(d: FormData) {
  const headers = [
    "date","startTime","durationMin","consultant",
    "patronName","patronEmail","affiliation","department",
    "channel","type","topics","summary","nextSteps",
    "effortPrep","effortLive","effortFollowup","consentToEmail","tags",
  ];
  const row = [
    d.date,
    d.startTime,
    String(d.durationMin),
    d.consultant,
    d.patronName,
    d.patronEmail,
    d.affiliation,
    d.department || "",
    d.channel,
    d.type,
    d.topics.join("; "),
    JSON.stringify(d.summary.replace(/\n/g, " ")),
    JSON.stringify((d.nextSteps || "").replace(/\n/g, " ")),
    String(d.effort.prep),
    String(d.effort.live),
    String(d.effort.followup),
    d.consentToEmail ? "true" : "false",
    d.tags.join("; "),
  ];
  return headers.join(",") + "\n" + row.join(",");
}

function download(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [step, setStep] = useState<Step>("Basics");
  const [data, setData] = useState<FormData>(() => {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      try {
        return { ...DEFAULTS, ...JSON.parse(raw) };
      } catch {}
    }
    return DEFAULTS;
  });

  // autosave
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }, [data]);

  const progress = useMemo(() => {
    const idx = STEPS.indexOf(step);
    return Math.round(((idx + 1) / STEPS.length) * 100);
  }, [step]);

  const update = <K extends keyof FormData>(key: K, value: FormData[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  const onSubmit = () => {
    // frontend-only: download CSV
    download(`consult_${data.date}_${data.patronName.replace(/\s+/g, "_")}.csv`, toCSV(data));
    // reset the form
    localStorage.removeItem(LS_KEY);
    setData(DEFAULTS);
    setStep("Basics");
  };

  const addChip = (key: "topics" | "tags", value: string) => {
    const v = value.trim();
    if (!v) return;
    setData((d) => {
      const arr = new Set(d[key]);
      arr.add(v);
      return { ...d, [key]: Array.from(arr) };
    });
  };

  const removeChip = (key: "topics" | "tags", value: string) => {
    setData((d) => ({ ...d, [key]: d[key].filter((x) => x !== value) }));
  };

  return (
    <div className="container">
      <div className="card">
        <header className="card-header">
          <div>
            <h1>Consult Manager</h1>
            <p className="muted">Frontend-only • 4 quick steps • Autosaves locally</p>
          </div>
          <div className="actions">
            <button
              className="btn btn-outline"
              onClick={() => {
                localStorage.removeItem(LS_KEY);
                setData(DEFAULTS);
              }}
              title="Clear draft"
            >
              Clear draft
            </button>
            <button
              className="btn btn-outline"
              onClick={() => download("consult_draft.csv", toCSV(data))}
            >
              Export CSV
            </button>
          </div>
        </header>

        <div className="progress">
          <div className="bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-label">
          Step {STEPS.indexOf(step) + 1} of {STEPS.length}: <strong>{step}</strong>
        </div>

        {/* CONTENT */}
        <div className="content">
          {step === "Basics" && (
            <div className="grid two">
              <Field label="Date">
                <input
                  type="date"
                  value={data.date}
                  onChange={(e) => update("date", e.target.value)}
                />
              </Field>

              <Field label="Start time">
                <input
                  type="time"
                  value={data.startTime}
                  onChange={(e) => update("startTime", e.target.value)}
                />
              </Field>

              <Field label="Duration (min)">
                <div className="row">
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={data.durationMin}
                    onChange={(e) => update("durationMin", Number(e.target.value || 0))}
                  />
                  {[30, 45, 60, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="chip-btn"
                      onClick={() => update("durationMin", m)}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
                <div className="hint">≈ {minutesToHHMM(data.durationMin)}</div>
              </Field>

              <Field label="Consultant">
                <input
                  type="text"
                  placeholder="Your name"
                  value={data.consultant}
                  onChange={(e) => update("consultant", e.target.value)}
                />
              </Field>
            </div>
          )}

          {step === "Session" && (
            <div className="grid two">
              <Field label="Patron name">
                <input
                  type="text"
                  placeholder="Full name"
                  value={data.patronName}
                  onChange={(e) => update("patronName", e.target.value)}
                />
              </Field>

              <Field label="Email">
                <input
                  type="email"
                  placeholder="name@school.edu"
                  value={data.patronEmail}
                  onChange={(e) => update("patronEmail", e.target.value)}
                />
              </Field>

              <Field label="Affiliation">
                <select
                  value={data.affiliation}
                  onChange={(e) => update("affiliation", e.target.value)}
                >
                  {AFFILIATIONS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </Field>

              <Field label="Department (optional)">
                <input
                  type="text"
                  placeholder="e.g., Biology"
                  value={data.department}
                  onChange={(e) => update("department", e.target.value)}
                />
              </Field>

              <Field label="Channel">
                <select value={data.channel} onChange={(e) => update("channel", e.target.value)}>
                  {CHANNELS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>

              <Field label="Type">
                <select value={data.type} onChange={(e) => update("type", e.target.value)}>
                  {TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </Field>

              <div className="full">
                <Field label="Topics">
                  <ChipEditor
                    value={data.topics}
                    presets={TOPIC_PRESETS}
                    onAdd={(v) => addChip("topics", v)}
                    onRemove={(v) => removeChip("topics", v)}
                    placeholder="Type a topic and press Add"
                  />
                </Field>
              </div>
            </div>
          )}

          {step === "Outcomes" && (
            <div className="grid one">
              <Field label="Summary (what did you cover?)">
                <textarea
                  rows={5}
                  value={data.summary}
                  onChange={(e) => update("summary", e.target.value)}
                  placeholder="Short, plain-language summary…"
                />
                <div className="hint right">{data.summary.length}/1000</div>
              </Field>

              <Field label="Next steps (optional)">
                <textarea
                  rows={4}
                  value={data.nextSteps}
                  onChange={(e) => update("nextSteps", e.target.value)}
                  placeholder="Action items, links, follow-ups…"
                />
                <div className="hint right">{data.nextSteps.length}/500</div>
              </Field>

              <div className="grid three">
                <Field label="Time: Prep (min)">
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={data.effort.prep}
                    onChange={(e) =>
                      setData((d) => ({ ...d, effort: { ...d.effort, prep: Number(e.target.value || 0) } }))
                    }
                  />
                </Field>

                <Field label="Time: Live (min)">
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={data.effort.live}
                    onChange={(e) =>
                      setData((d) => ({ ...d, effort: { ...d.effort, live: Number(e.target.value || 0) } }))
                    }
                  />
                </Field>

                <Field label="Time: Follow-up (min)">
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={data.effort.followup}
                    onChange={(e) =>
                      setData((d) => ({ ...d, effort: { ...d.effort, followup: Number(e.target.value || 0) } }))
                    }
                  />
                </Field>
              </div>

              <label className="row gap">
                <input
                  type="checkbox"
                  checked={data.consentToEmail}
                  onChange={(e) => update("consentToEmail", e.target.checked)}
                />
                Patron consented to follow-up email
              </label>

              <Field label="Tags (optional)">
                <ChipEditor
                  value={data.tags}
                  presets={["IRB", "Grant", "Capstone", "Thesis", "Quick Win"]}
                  onAdd={(v) => addChip("tags", v)}
                  onRemove={(v) => removeChip("tags", v)}
                  placeholder="Add a tag and press Add"
                />
              </Field>
            </div>
          )}

          {step === "Review" && (
            <div className="review">
              <div className="grid two">
                <Summary label="Date" value={data.date} />
                <Summary label="Start time" value={data.startTime} />
                <Summary label="Duration" value={`${data.durationMin} min (${minutesToHHMM(data.durationMin)})`} />
                <Summary label="Consultant" value={data.consultant || "—"} />
                <Summary label="Patron" value={`${data.patronName || "—"} (${data.patronEmail || "—"})`} />
                <Summary label="Affiliation" value={data.affiliation} />
                <Summary label="Department" value={data.department || "—"} />
                <Summary label="Channel / Type" value={`${data.channel} • ${data.type}`} />
                <Summary label="Topics" value={data.topics.join(", ") || "—"} />
                <Summary label="Tags" value={data.tags.join(", ") || "—"} />
              </div>

              <div className="block">
                <div className="label">Summary</div>
                <div className="box">{data.summary || "—"}</div>
              </div>

              <div className="block">
                <div className="label">Next steps</div>
                <div className="box">{data.nextSteps || "—"}</div>
              </div>

              <div className="kpis">
                <KPI title="Prep" value={`${data.effort.prep}m`} />
                <KPI title="Live" value={`${data.effort.live}m`} />
                <KPI title="Follow-up" value={`${data.effort.followup}m`} />
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <footer className="footer">
          <div className="muted small">Draft autosaves locally</div>
          <div className="row gap">
            {step !== "Basics" && (
              <button className="btn btn-outline" onClick={() => setStep(STEPS[STEPS.indexOf(step) - 1])}>
                Back
              </button>
            )}
            {step !== "Review" ? (
              <button
                className="btn"
                onClick={() => {
                  // minimal validation on step change
                  if (step === "Basics") {
                    if (!data.date || !data.startTime || !data.consultant) {
                      alert("Please fill Date, Start time, and Consultant.");
                      return;
                    }
                  }
                  if (step === "Session") {
                    if (!data.patronName || !data.patronEmail || data.topics.length === 0) {
                      alert("Please fill Patron name/email and at least one Topic.");
                      return;
                    }
                  }
                  setStep(STEPS[STEPS.indexOf(step) + 1]);
                }}
              >
                Next
              </button>
            ) : (
              <button className="btn" onClick={onSubmit}>Submit</button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <div className="label">{label}</div>
      {children}
    </label>
  );
}

function ChipEditor({
  value, presets, onAdd, onRemove, placeholder,
}: {
  value: string[];
  presets?: string[];
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState("");
  return (
    <>
      <div className="chips">
        {value.map((t) => (
          <span className="chip" key={t}>
            {t}
            <button className="chip-x" type="button" onClick={() => onRemove(t)} aria-label={`Remove ${t}`}>×</button>
          </span>
        ))}
      </div>
      <div className="row gap">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (input.trim()) onAdd(input);
              setInput("");
            }
          }}
          placeholder={placeholder || "Add and press Enter"}
        />
        <button type="button" className="btn btn-outline" onClick={() => { if (input.trim()) onAdd(input); setInput(""); }}>
          Add
        </button>
      </div>
      {presets && (
        <div className="preset-row">
          {presets.map((p) => (
            <button key={p} type="button" className="chip-btn" onClick={() => onAdd(p)}>
              {p}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary">
      <div className="label small">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}

function KPI({ title, value }: { title: string; value: string }) {
  return (
    <div className="kpi">
      <div className="kpi-title">{title}</div>
      <div className="kpi-value">{value}</div>
    </div>
  );
}
