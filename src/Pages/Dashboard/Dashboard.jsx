import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../../assets/images/logo.png";
import seed from "../../data/inventorySeed.js";
import BikeCard from "../../components/Showroom/BikeCard.jsx";
import BikeImage from "../../components/Showroom/BikeImage.jsx";
import { BRAND_RED, CATEGORIES, isCloudinary, sortBikes } from "../../lib/inventory.js";
import {
  BRANCH,
  REPO,
  clearToken,
  createClient,
  getSavedToken,
  prepareImage,
  saveToken,
} from "../../lib/github.js";
import "./Dashboard.css";

const ACCENTS = ["#ff1414", "#ff7a1a", "#f5b942", "#22e06b", "#19c3d6", "#8fd3ef", "#2f6bff", "#9b5cff", "#d9dde3"];
const BRANDS = ["Honda", "Yamaha", "Suzuki", "Kawasaki", "Vespa", "Piaggio", "Aprilia"];

/* ---------------------------------------------------------------
   Helpers
--------------------------------------------------------------- */

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);

function newBike() {
  return {
    id: `bike-${Date.now().toString(36)}`,
    brand: "Honda",
    model: "",
    variant: "",
    category: "Scooter",
    tag: "New Arrival",
    price: "",
    description: "",
    image: "",
    display: "cutout",
    removeBg: false,
    accent: BRAND_RED,
    status: "available",
    featured: false,
    hidden: false,
  };
}

/* ---------------------------------------------------------------
   Icons
--------------------------------------------------------------- */

const Icon = {
  plus: "M12 5v14M5 12h14",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  eyeOff: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.1 6.1C3.4 7.9 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.6 4.9-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2",
  star: "m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9L12 3Z",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  up: "m6 15 6-6 6 6",
  down: "m6 9 6 6 6-6",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  upload: "M12 16V4m0 0-5 5m5-5 5 5M4 20h16",
  link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4",
};

function Svg({ d, filled = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={d}
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------------------------------------------------------------
   Login
--------------------------------------------------------------- */

const TOKEN_URL =
  "https://github.com/settings/personal-access-tokens/new?name=Custom%20Mechanics%20dashboard&description=Marketplace%20dashboard&contents=write&actions=read";

function Login({ onLogin, initialError }) {
  const [token, setToken] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError || "");
  const [help, setHelp] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const value = token.trim();
      const login = await createClient(value).verify();
      saveToken(value, remember);
      await onLogin(value, login);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="db-login">
      <div className="db-login-glow" aria-hidden="true" />
      <form className="db-login-card" onSubmit={submit}>
        <img src={logo} alt="Custom Mechanics" className="db-login-logo" />
        <p className="db-eyebrow">Marketplace dashboard</p>
        <h1>
          <span>Welcome</span> back.
        </h1>
        <p className="db-muted">Sign in with your GitHub access token to add bikes and update the marketplace.</p>

        <label className="db-field">
          <span>GitHub access token</span>
          <input
            type="password"
            autoComplete="current-password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="github_pat_…"
            autoFocus
            required
          />
        </label>

        <label className="db-switch">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span className="db-switch-ui" />
          <span>
            <strong>Keep me signed in on this device</strong>
            <small>Only tick this on your own computer.</small>
          </span>
        </label>

        {error && <p className="db-error">{error}</p>}
        <button className="db-btn db-btn--primary db-btn--block" disabled={busy || !token.trim()}>
          {busy ? "Checking…" : "Sign in"}
        </button>

        <button type="button" className="db-help-toggle" onClick={() => setHelp((h) => !h)} aria-expanded={help}>
          {help ? "Hide" : "How do I get a token?"}
        </button>
        {help && (
          <ol className="db-help">
            <li>
              Open{" "}
              <a href={TOKEN_URL} target="_blank" rel="noopener noreferrer">
                GitHub → New fine-grained token
              </a>{" "}
              (signed in as the repo owner).
            </li>
            <li>
              <b>Repository access:</b> Only select repositories → <code>{REPO.split("/")[1]}</code>
            </li>
            <li>
              <b>Permissions:</b> Contents → <i>Read and write</i>, Actions → <i>Read-only</i>
            </li>
            <li>Choose an expiry (e.g. 1 year), generate, and paste the token here.</li>
          </ol>
        )}

        <Link to="/marketplace" className="db-link">
          ← Back to the marketplace
        </Link>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------------
   Image picker
--------------------------------------------------------------- */

function ImagePicker({ bike, previewBike, onChange, onStageImage, notify }) {
  const [mode, setMode] = useState(/^https:/.test(bike.image || "") ? "link" : "upload");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [link, setLink] = useState(bike.image?.startsWith("http") ? bike.image : "");
  const inputRef = useRef(null);

  const upload = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      notify("Please choose a JPG, PNG or WebP image.", "error");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      notify("That image is over 15 MB — please use a smaller one.", "error");
      return;
    }
    setUploading(true);
    try {
      const img = await prepareImage(file);
      const base = `${slug(`${bike.brand} ${bike.model}`) || "bike"}-${Date.now().toString(36)}`;
      const path = `/inventory/uploads/${base}.${img.ext}`;
      const thumb = `/inventory/uploads/sm/${base}.${img.small.ext}`;
      onStageImage(path, img);
      onStageImage(thumb, img.small);
      onChange({ image: path, thumb, display: img.transparent ? "cutout" : "photo", removeBg: false });
      notify(
        img.transparent
          ? "Image ready — transparent background detected. It uploads when you publish."
          : "Image ready — it uploads when you publish. Tip: transparent PNGs float on the showroom stage."
      );
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const applyLink = () => {
    const url = link.trim();
    if (!/^https:\/\//.test(url)) {
      notify("Paste a full image link starting with https://", "error");
      return;
    }
    const cld = isCloudinary(url);
    const transparentExt = /\.png(\?|$)/i.test(url) || /\.webp(\?|$)/i.test(url);
    onChange({ image: url, thumb: "", removeBg: cld, display: cld || transparentExt ? "cutout" : "photo" });
  };

  return (
    <div className="db-image">
      <div className="db-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "upload"} className={mode === "upload" ? "is-active" : ""} onClick={() => setMode("upload")}>
          <Svg d={Icon.upload} /> Upload
        </button>
        <button type="button" role="tab" aria-selected={mode === "link"} className={mode === "link" ? "is-active" : ""} onClick={() => setMode("link")}>
          <Svg d={Icon.link} /> Paste link
        </button>
      </div>

      {mode === "upload" ? (
        <div
          className={`db-drop ${dragging ? "is-dragging" : ""} ${uploading ? "is-busy" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            upload(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        >
          {bike.image ? (
            <BikeImage bike={previewBike} width={300} className="db-drop-thumb" alt="" />
          ) : (
            <span className="db-drop-icon">
              <Svg d={Icon.upload} />
            </span>
          )}
          <div>
            <strong>{uploading ? "Uploading…" : bike.image ? "Replace image" : "Drop a bike photo here"}</strong>
            <span>
              JPG, PNG or WebP · max 15 MB
              {" · transparent PNGs look best · resized automatically"}
            </span>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <div className="db-linkrow">
          <input
            type="url"
            placeholder="https://res.cloudinary.com/…/bike.png"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyLink())}
          />
          <button type="button" className="db-btn db-btn--primary" onClick={applyLink}>
            Use link
          </button>
        </div>
      )}

      {isCloudinary(bike.image) && (
        <label className="db-switch">
          <input type="checkbox" checked={!!bike.removeBg} onChange={(e) => onChange({ removeBg: e.target.checked, display: e.target.checked ? "cutout" : bike.display })} />
          <span className="db-switch-ui" />
          <span>
            <strong>Remove background automatically</strong>
            <small>Cloudinary cuts the bike out so it floats on the showroom stage.</small>
          </span>
        </label>
      )}

      {bike.image && !(bike.removeBg && isCloudinary(bike.image)) && (
        <div className="db-seg" role="radiogroup" aria-label="Image style">
          <button type="button" className={bike.display !== "photo" ? "is-active" : ""} onClick={() => onChange({ display: "cutout" })}>
            Cut-out (transparent)
          </button>
          <button type="button" className={bike.display === "photo" ? "is-active" : ""} onClick={() => onChange({ display: "photo" })}>
            Full photo
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   Editor
--------------------------------------------------------------- */

function Editor({ bike, previewBike, index, onChange, onDelete, onStageImage, notify }) {
  const [imgState, setImgState] = useState("ready");
  const handleState = useCallback((s) => setImgState(s), []);

  const set = (key) => (e) => onChange({ [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <div className="db-editor">
      <div className="db-preview">
        <div className="db-preview-label">
          <span>Live preview</span>
          {bike.image && bike.removeBg && imgState === "processing" && <em className="db-pill db-pill--warn">Removing background… first time takes ~20s</em>}
          {bike.image && bike.removeBg && imgState === "fallback" && <em className="db-pill db-pill--warn">Background removal unavailable — showing photo</em>}
        </div>
        {bike.image ? (
          <BikeCard bike={{ ...previewBike, model: bike.model || "Model name" }} index={index} static />
        ) : (
          <div className="db-preview-empty">Add an image to see the card</div>
        )}
        {/* Hidden probe so we know when Cloudinary has finished cutting out the bike */}
        {bike.image && bike.removeBg && <BikeImage bike={bike} width={800} hidden onStateChange={handleState} alt="" />}
      </div>

      <div className="db-form">
        <section>
          <h3>Bike</h3>
          <div className="db-row">
            <label className="db-field">
              <span>Brand</span>
              <input list="db-brands" value={bike.brand} onChange={set("brand")} placeholder="Honda" />
              <datalist id="db-brands">
                {BRANDS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </label>
            <label className="db-field">
              <span>Model name *</span>
              <input value={bike.model} onChange={set("model")} placeholder="Vario 125" autoFocus={!bike.model} />
            </label>
          </div>
          <div className="db-row">
            <label className="db-field">
              <span>Colour / variant</span>
              <input value={bike.variant} onChange={set("variant")} placeholder="Matte Black" />
            </label>
            <label className="db-field">
              <span>Type</span>
              <select value={bike.category} onChange={set("category")}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section>
          <h3>Image *</h3>
          <ImagePicker bike={bike} previewBike={previewBike} onChange={onChange} onStageImage={onStageImage} notify={notify} />
        </section>

        <section>
          <h3>Showroom</h3>
          <div className="db-row">
            <label className="db-field">
              <span>Badge</span>
              <input value={bike.tag} onChange={set("tag")} placeholder="New Arrival, Hot, Sale…" maxLength={24} />
            </label>
            <label className="db-field">
              <span>Price (optional)</span>
              <input value={bike.price} onChange={set("price")} placeholder="$4,500" maxLength={24} />
            </label>
          </div>
          <label className="db-field">
            <span>Short description (optional)</span>
            <textarea value={bike.description} onChange={set("description")} rows={3} maxLength={400} placeholder="Shown in the hero and quick view." />
          </label>

          <div className="db-field">
            <span>Glow colour</span>
            <div className="db-swatches">
              {ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`db-swatch ${bike.accent === c ? "is-active" : ""}`}
                  style={{ background: c }}
                  onClick={() => onChange({ accent: c })}
                  aria-label={`Use colour ${c}`}
                />
              ))}
              <label className="db-swatch db-swatch--custom" title="Custom colour">
                <input type="color" value={bike.accent} onChange={set("accent")} />
              </label>
            </div>
          </div>

          <div className="db-row">
            <label className="db-field">
              <span>Availability</span>
              <select value={bike.status} onChange={set("status")}>
                <option value="available">In stock</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </label>
          </div>

          <label className="db-switch">
            <input type="checkbox" checked={!!bike.featured} onChange={set("featured")} />
            <span className="db-switch-ui" />
            <span>
              <strong>Feature in the hero showroom</strong>
              <small>Up to 8 featured bikes rotate at the top of the page.</small>
            </span>
          </label>
          <label className="db-switch">
            <input type="checkbox" checked={!bike.hidden} onChange={(e) => onChange({ hidden: !e.target.checked })} />
            <span className="db-switch-ui" />
            <span>
              <strong>Visible on the marketplace</strong>
              <small>Turn off to hide the bike without deleting it.</small>
            </span>
          </label>
        </section>

        <button type="button" className="db-btn db-btn--danger" onClick={onDelete}>
          <Svg d={Icon.trash} /> Delete this bike
        </button>
      </div>
    </div>
  );
}

function DeployStatus({ deploy }) {
  if (deploy.status === "failure") {
    return (
      <>
        <i className="db-dot" /> Saved, but the website deploy failed —{" "}
        <a href={`https://github.com/${REPO}/actions`} target="_blank" rel="noopener noreferrer">
          check GitHub Actions
        </a>
      </>
    );
  }
  if (deploy.status === "unknown" || (deploy.checks || 0) > 30) {
    return (
      <>
        <i className="db-dot db-dot--ok" /> Saved — the website updates in about 1–2 minutes
      </>
    );
  }
  return (
    <>
      <i className="db-spinner" /> Saved — updating the website…
      <small> usually 1–2 min</small>
    </>
  );
}

/* ---------------------------------------------------------------
   Dashboard
--------------------------------------------------------------- */

export default function Dashboard() {
  const [auth, setAuth] = useState(() => ({ status: getSavedToken() ? "loading" : "out", user: "", error: "" }));
  const clientRef = useRef(null);
  const [fileSha, setFileSha] = useState(null);
  const [staged, setStaged] = useState({}); // path -> { dataUrl, base64 } for images not yet published
  const [deploy, setDeploy] = useState(null); // { sha, status }
  const [items, setItems] = useState([]);
  const [saved, setSaved] = useState("[]");
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [usingSeed, setUsingSeed] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const dragId = useRef(null);

  const dirty = useMemo(() => JSON.stringify(items) !== saved, [items, saved]);
  const selectedIndex = items.findIndex((b) => b.id === selectedId);
  const selected = items[selectedIndex] || null;

  /* Images picked in this session show from memory until the site redeploys. */
  const forPreview = useCallback(
    (bike) =>
      staged[bike.image]
        ? { ...bike, image: staged[bike.image].dataUrl, thumb: staged[bike.thumb]?.dataUrl || "" }
        : bike,
    [staged]
  );

  const notify = useCallback((text, type = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === "error" ? 6000 : 3500);
  }, []);

  /* Page meta: keep the dashboard out of search engines */
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Dashboard · Custom Mechanics";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      document.title = prevTitle;
      meta.remove();
    };
  }, []);

  const load = useCallback(async () => {
    const res = await clientRef.current.readInventory();
    const has = Array.isArray(res.items);
    const list = sortBikes(has ? res.items : seed);
    setUsingSeed(!has);
    setItems(list);
    setSaved(has ? JSON.stringify(list) : "[]");
    setFileSha(res.sha);
    setLastSaved(res.updatedAt);
    setSelectedId((id) => (id && list.some((b) => b.id === id) ? id : list[0]?.id ?? null));
  }, []);

  const signIn = useCallback(
    async (token, user = "") => {
      clientRef.current = createClient(token);
      await load();
      setAuth({ status: "in", user, error: "" });
    },
    [load]
  );

  /* Resume a saved session */
  useEffect(() => {
    const token = getSavedToken();
    if (!token) return;
    createClient(token)
      .verify()
      .then((user) => signIn(token, user))
      .catch((err) => {
        if (err.status === 401) clearToken();
        setAuth({ status: "out", user: "", error: err.message });
      });
  }, [signIn]);

  /* Follow the GitHub Action that deploys a publish */
  useEffect(() => {
    if (!deploy || !["queued", "running"].includes(deploy.status)) return;
    const id = setTimeout(async () => {
      const status = await clientRef.current.deployStatus(deploy.sha);
      setDeploy((d) => (d && d.sha === deploy.sha ? { ...d, status, checks: (d.checks || 0) + 1 } : d));
    }, 8000);
    return () => clearTimeout(id);
  }, [deploy]);

  /* Warn before leaving with unsaved work */
  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  /* Ctrl/Cmd + S to save */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        document.getElementById("db-save")?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const update = (id, patch) => setItems((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const add = () => {
    const bike = newBike();
    setItems((list) => [bike, ...list]);
    setSelectedId(bike.id);
    setQuery("");
  };

  const duplicate = (bike) => {
    const copy = { ...bike, id: `${slug(bike.model || "bike")}-${Date.now().toString(36)}`, featured: false };
    setItems((list) => {
      const i = list.findIndex((b) => b.id === bike.id);
      const next = [...list];
      next.splice(i + 1, 0, copy);
      return next;
    });
    setSelectedId(copy.id);
  };

  const remove = (bike) => {
    if (!window.confirm(`Delete ${bike.brand} ${bike.model || "this bike"}? You can still discard changes before saving.`)) return;
    setItems((list) => {
      const i = list.findIndex((b) => b.id === bike.id);
      const next = list.filter((b) => b.id !== bike.id);
      if (selectedId === bike.id) setSelectedId(next[Math.min(i, next.length - 1)]?.id ?? null);
      return next;
    });
  };

  const move = (id, delta) =>
    setItems((list) => {
      const i = list.findIndex((b) => b.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const dropOn = (targetId) => {
    const from = dragId.current;
    dragId.current = null;
    if (!from || from === targetId) return;
    setItems((list) => {
      const next = [...list];
      const i = next.findIndex((b) => b.id === from);
      const [moved] = next.splice(i, 1);
      const j = next.findIndex((b) => b.id === targetId);
      next.splice(j, 0, moved);
      return next;
    });
  };

  const save = async (force = false) => {
    const invalid = items.find((b) => !b.model.trim() || !b.image);
    if (invalid) {
      setSelectedId(invalid.id);
      notify("Every bike needs a model name and an image before publishing.", "error");
      return;
    }
    setSaving(true);
    try {
      const list = items.map((b, order) => ({ ...b, model: b.model.trim(), order }));
      const updatedAt = new Date().toISOString();
      const used = new Set(list.flatMap((b) => [b.image, b.thumb]));
      const images = Object.entries(staged)
        .filter(([path]) => used.has(path))
        .map(([path, img]) => ({ path: `public${path}`, base64: img.base64 }));

      const res = await clientRef.current.publish({
        inventory: { version: 1, updatedAt, items: list },
        images,
        message: `Marketplace: update inventory (${list.length} bikes${images.length ? `, ${images.length} new image${images.length > 1 ? "s" : ""}` : ""})`,
        expectedSha: fileSha,
        force,
      });

      setItems(list);
      setSaved(JSON.stringify(list));
      setFileSha(res.inventorySha);
      setUsingSeed(false);
      setLastSaved(updatedAt);
      setDeploy({ sha: res.commitSha, status: "queued", checks: 0 });
      notify("Saved! The website is updating — live in about 1–2 minutes.");
    } catch (err) {
      if (err.status === 409 && err.message === "CONFLICT") {
        if (
          window.confirm(
            "The bike list was changed somewhere else since you opened the dashboard.\n\nOK = publish yours anyway (replaces the other changes)\nCancel = keep editing"
          )
        ) {
          setSaving(false);
          return save(true);
        }
      } else {
        if (err.status === 401) {
          clearToken();
          setAuth({ status: "out", user: "", error: err.message });
        }
        notify(err.message, "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    if (!window.confirm("Discard all unsaved changes?")) return;
    const list = usingSeed ? sortBikes(seed) : JSON.parse(saved);
    setItems(list);
    if (!list.find((b) => b.id === selectedId)) setSelectedId(list[0]?.id ?? null);
  };

  const logout = () => {
    if (dirty && !window.confirm("You have unsaved changes. Sign out anyway?")) return;
    clearToken();
    clientRef.current = null;
    setAuth({ status: "out", user: "", error: "" });
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((b) => `${b.brand} ${b.model} ${b.variant}`.toLowerCase().includes(q)) : items;
  }, [items, query]);

  const stats = useMemo(
    () => ({
      live: items.filter((b) => !b.hidden).length,
      hidden: items.filter((b) => b.hidden).length,
      featured: items.filter((b) => b.featured && !b.hidden).length,
      sold: items.filter((b) => b.status === "sold").length,
    }),
    [items]
  );

  if (auth.status === "loading") {
    return (
      <div className="db-loading">
        <img src={logo} alt="" />
      </div>
    );
  }

  if (auth.status === "out") {
    return (
      <Login
        initialError={auth.error}
        onLogin={async (token, user) => {
          try {
            await signIn(token, user);
          } catch (err) {
            notify(err.message, "error");
          }
        }}
      />
    );
  }

  return (
    <div className="db">
      <header className="db-top">
        <Link to="/" className="db-brand">
          <img src={logo} alt="Custom Mechanics" />
          <span>
            <strong>Marketplace</strong>
            <small>Dashboard</small>
          </span>
        </Link>

        <div className="db-top-stats">
          <span>
            <b>{stats.live}</b> live
          </span>
          <span>
            <b>{stats.featured}</b> featured
          </span>
          <span>
            <b>{stats.hidden}</b> hidden
          </span>
          <span>
            <b>{stats.sold}</b> sold
          </span>
        </div>

        <div className="db-top-actions">
          <span className="db-user" title={`Publishing to ${REPO} (${BRANCH})`}>
            {auth.user ? `@${auth.user}` : "Signed in"} · {BRANCH}
          </span>
          <a href="/marketplace" target="_blank" rel="noopener noreferrer" className="db-btn db-btn--ghost">
            <Svg d={Icon.external} /> View marketplace
          </a>
          <button type="button" className="db-btn db-btn--icon" onClick={logout} title="Sign out" aria-label="Sign out">
            <Svg d={Icon.logout} />
          </button>
        </div>
      </header>

      {usingSeed && (
        <div className="db-banner">
          You&apos;re looking at the starting inventory. Make your changes and press <b>Save &amp; publish</b> to take
          control of the marketplace from here.
        </div>
      )}

      <div className="db-main">
        <aside className="db-list">
          <div className="db-list-head">
            <h2>
              Inventory <span>{items.length}</span>
            </h2>
            <button type="button" className="db-btn db-btn--primary" onClick={add}>
              <Svg d={Icon.plus} /> Add bike
            </button>
          </div>

          <label className="db-search">
            <Svg d={Icon.search} />
            <input type="search" placeholder="Search inventory" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>

          <p className="db-hint">Drag to reorder — the order here is the order on the website.</p>

          <ul className="db-rows">
            {visible.map((bike) => {
              const i = items.indexOf(bike);
              return (
                <li
                  key={bike.id}
                  className={`db-rowitem ${bike.id === selectedId ? "is-selected" : ""} ${bike.hidden ? "is-hidden" : ""}`}
                  draggable={!query}
                  onDragStart={(e) => {
                    dragId.current = bike.id;
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    dropOn(bike.id);
                  }}
                  onClick={() => setSelectedId(bike.id)}
                  style={{ "--accent": bike.accent }}
                >
                  <span className="db-grip" aria-hidden="true">
                    <Svg d={Icon.grip} />
                  </span>
                  <span className="db-thumb">{bike.image ? <BikeImage bike={forPreview(bike)} width={200} alt="" loading="lazy" /> : <i>?</i>}</span>
                  <span className="db-rowtext">
                    <strong>
                      {bike.brand} {bike.model || <em>Untitled</em>}
                    </strong>
                    <small>
                      {bike.variant || "—"}
                      {bike.status !== "available" && <b className={`db-tag db-tag--${bike.status}`}>{bike.status}</b>}
                      {bike.hidden && <b className="db-tag">hidden</b>}
                    </small>
                  </span>
                  <span className="db-rowactions" onClick={(e) => e.stopPropagation()}>
                    <button type="button" className={bike.featured ? "is-on" : ""} onClick={() => update(bike.id, { featured: !bike.featured })} title="Feature in hero" aria-label="Toggle featured">
                      <Svg d={Icon.star} filled={bike.featured} />
                    </button>
                    <button type="button" onClick={() => update(bike.id, { hidden: !bike.hidden })} title={bike.hidden ? "Show" : "Hide"} aria-label="Toggle visibility">
                      <Svg d={bike.hidden ? Icon.eyeOff : Icon.eye} />
                    </button>
                    <button type="button" onClick={() => duplicate(bike)} title="Duplicate" aria-label="Duplicate">
                      <Svg d={Icon.copy} />
                    </button>
                    <span className="db-updown">
                      <button type="button" onClick={() => move(bike.id, -1)} disabled={i === 0} aria-label="Move up">
                        <Svg d={Icon.up} />
                      </button>
                      <button type="button" onClick={() => move(bike.id, 1)} disabled={i === items.length - 1} aria-label="Move down">
                        <Svg d={Icon.down} />
                      </button>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          {visible.length === 0 && <p className="db-muted db-pad">No bikes found.</p>}
        </aside>

        <main className="db-panel">
          {selected ? (
            <Editor
              key={selected.id}
              bike={selected}
              previewBike={forPreview(selected)}
              index={selectedIndex}
              notify={notify}
              onStageImage={(path, img) => setStaged((st) => ({ ...st, [path]: img }))}
              onChange={(patch) => update(selected.id, patch)}
              onDelete={() => remove(selected)}
            />
          ) : (
            <div className="db-empty">
              <p>Select a bike to edit, or add a new one.</p>
              <button type="button" className="db-btn db-btn--primary" onClick={add}>
                <Svg d={Icon.plus} /> Add bike
              </button>
            </div>
          )}
        </main>
      </div>

      <div className={`db-savebar ${dirty ? "is-dirty" : ""}`}>
        <span className="db-savebar-text">
          {dirty ? (
            <>
              <i className="db-dot" /> Unsaved changes
            </>
          ) : deploy && deploy.status !== "success" ? (
            <DeployStatus deploy={deploy} />
          ) : (
            <>
              <i className="db-dot db-dot--ok" /> {deploy ? "Live on the website" : "All changes published"}
              {lastSaved && <small> · {new Date(lastSaved).toLocaleString()}</small>}
            </>
          )}
        </span>
        <div>
          <button type="button" className="db-btn db-btn--ghost" onClick={discard} disabled={!dirty || saving}>
            Discard
          </button>
          <button id="db-save" type="button" className="db-btn db-btn--primary" onClick={() => save()} disabled={!dirty || saving}>
            {saving ? "Publishing…" : "Save & publish"}
          </button>
        </div>
      </div>

      <div className="db-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`db-toast db-toast--${t.type}`}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
