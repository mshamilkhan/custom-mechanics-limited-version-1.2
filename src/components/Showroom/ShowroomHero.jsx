import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BikeImage from "./BikeImage.jsx";
import { isCutout, quoteUrl } from "../../lib/inventory.js";
import { useInView } from "../../lib/motion.js";
import "./ShowroomHero.css";

const AUTOPLAY_MS = 6500;

function Chevron({ dir = "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={dir === "right" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ShowroomHero({ bikes, total, onOpen }) {
  const [rawActive, setActive] = useState(0);
  const [dir, setDir] = useState(1);
  const [hovered, setHovered] = useState(false);
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const visible = useInView(rootRef);

  const count = bikes.length;
  const active = count ? rawActive % count : 0;
  const bike = bikes[active];
  const paused = hovered || !visible;

  const go = useCallback(
    (next, direction) => {
      if (!count) return;
      const target = (next + count) % count;
      setDir(direction ?? (target > active ? 1 : -1));
      setActive(target);
    },
    [active, count]
  );

  /* Autoplay — only while the hero is on screen and the tab is visible */
  useEffect(() => {
    if (paused || count < 2) return;
    const id = setTimeout(() => {
      if (!document.hidden) go(active + 1, 1);
    }, AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [active, paused, count, go]);

  /* Warm the next bike's image so slides change instantly */
  useEffect(() => {
    const next = bikes[(active + 1) % (count || 1)];
    if (next?.image) new Image().src = next.image;
  }, [active, bikes, count]);

  /* Mouse parallax: one rAF loop that eases toward the pointer and stops when settled */
  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage || window.matchMedia("(hover: none)").matches) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      stage.style.setProperty("--tx", cx.toFixed(3));
      stage.style.setProperty("--ty", cy.toFixed(3));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e) => {
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") go(active + 1, 1);
    if (e.key === "ArrowLeft") go(active - 1, -1);
  };

  if (!bike) return null;
  const cutout = isCutout(bike);

  return (
    <section
      className={`sr ${visible ? "" : "is-offscreen"}`}
      ref={rootRef}
      style={{ "--accent": bike.accent || "#ff1414", "--dir": dir }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={onKeyDown}
      aria-roledescription="carousel"
      aria-label="Featured bikes"
    >
      <div className="sr-bg" aria-hidden="true">
        <span className="sr-grid" />
        <span className="sr-vignette" />
      </div>

      <div className="sr-ghost" aria-hidden="true">
        <div className="sr-ghost-track" key={`ghost-${bike.id}`}>
          <span>{bike.model}</span>
          <span>{bike.model}</span>
        </div>
      </div>

      <div className="sr-inner">
        <div className="sr-copy" key={`copy-${bike.id}`}>
          <p className="sr-eyebrow">
            <span className="sr-dot" /> Showroom · In stock now
          </p>

          <h1 className="sr-title">
            <span className="sr-line sr-brand">
              <span>{bike.brand}</span>
            </span>
            <span className="sr-line sr-model">
              <span>{bike.model}</span>
            </span>
          </h1>

          <div className="sr-sub">
            <div className="sr-specs">
              {bike.variant && <span>{bike.variant}</span>}
              {bike.category && <span>{bike.category}</span>}
              {bike.price && <span className="is-price">{bike.price}</span>}
            </div>
            <p className="sr-desc">
              {bike.description ||
                `Available now at Custom Mechanics, Hamilton. Message us for pricing and availability — and keep it running with our in-house servicing, repairs and accessories.`}
            </p>
          </div>

          <div className="sr-actions">
            <a className="sr-btn sr-btn--primary" href={quoteUrl(bike)} target="_blank" rel="noopener noreferrer">
              Get a Quote
            </a>
            <button type="button" className="sr-btn sr-btn--ghost" onClick={() => onOpen?.(bike)}>
              Quick View
            </button>
            <Link className="sr-btn sr-btn--text" to="/accessories">
              Buy Accessories →
            </Link>
          </div>
        </div>

        <div className="sr-stage" ref={stageRef}>
          <span className="sr-glow" aria-hidden="true" />
          <span className="sr-ring" aria-hidden="true" />
          <span className="sr-floor" aria-hidden="true" />
          <button
            type="button"
            className={`sr-bike ${cutout ? "" : "is-photo"}`}
            key={`bike-${bike.id}`}
            onClick={() => onOpen?.(bike)}
            aria-label={`Open ${bike.brand} ${bike.model}`}
          >
            <BikeImage bike={bike} width={1000} sizes="(max-width: 960px) 92vw, 54vw" fetchPriority="high" />
            {cutout && (
              <span className="sr-reflection" aria-hidden="true">
                <BikeImage bike={bike} width={1000} sizes="(max-width: 960px) 92vw, 54vw" alt="" />
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="sr-rail">
        <div className="sr-counter" aria-live="polite">
          <strong>{String(active + 1).padStart(2, "0")}</strong>
          <span>/ {String(count).padStart(2, "0")}</span>
        </div>

        <div className="sr-nav">
          <button type="button" className="sr-arrow" onClick={() => go(active - 1, -1)} aria-label="Previous bike">
            <Chevron dir="left" />
          </button>
          <button type="button" className="sr-arrow" onClick={() => go(active + 1, 1)} aria-label="Next bike">
            <Chevron />
          </button>
        </div>

        <div className="sr-thumbs" role="tablist" aria-label="Choose a featured bike">
          {bikes.map((b, i) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`${b.brand} ${b.model}${b.variant ? ` ${b.variant}` : ""}`}
              className={`sr-thumb ${i === active ? "is-active" : ""}`}
              style={{ "--thumb-accent": b.accent || "#ff1414" }}
              onClick={() => go(i)}
            >
              <BikeImage bike={b} width={240} alt="" loading="lazy" />
              <span className="sr-thumb-name">{b.model}</span>
              <span
                className={`sr-thumb-bar ${paused ? "is-paused" : ""}`}
                style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
              />
            </button>
          ))}
        </div>
      </div>

      <a
        className="sr-scroll"
        href="#lineup"
        aria-label={`Browse all ${total} bikes`}
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("lineup")?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        <span>All {total} bikes</span>
        <i />
      </a>
    </section>
  );
}
