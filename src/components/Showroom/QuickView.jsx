import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import BikeImage from "./BikeImage.jsx";
import { isCutout, quoteUrl } from "../../lib/inventory.js";
import "./QuickView.css";

export default function QuickView({ bike, bikes, onClose, onNavigate }) {
  const rootRef = useRef(null);
  const closeRef = useRef(null);
  const index = bike ? bikes.findIndex((b) => b.id === bike.id) : -1;

  const prev = () => onNavigate(bikes[(index - 1 + bikes.length) % bikes.length]);
  const next = () => onNavigate(bikes[(index + 1) % bikes.length]);

  /* Escape / arrow keys + lock page scroll */
  useEffect(() => {
    if (!bike) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  });

  useEffect(() => {
    if (bike) closeRef.current?.focus({ preventScroll: true });
  }, [bike?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!bike) return null;

  const cutout = isCutout(bike);

  return createPortal(
    <div
      className="qv"
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${bike.brand} ${bike.model}`}
      style={{ "--accent": bike.accent || "#ff1414" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="qv-panel">
        <button type="button" className="qv-close" onClick={onClose} ref={closeRef} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <div className="qv-stage">
          <span className="qv-ghost" aria-hidden="true">
            {bike.model}
          </span>
          <span className="qv-glow" aria-hidden="true" />
          <span className="qv-floor" aria-hidden="true" />
          <div className={`qv-bike ${cutout ? "" : "is-photo"}`} key={`qv-bike-${bike.id}`}>
            <BikeImage bike={bike} width={1000} sizes="(max-width: 900px) 92vw, 52vw" />
          </div>

          {bikes.length > 1 && (
            <div className="qv-nav">
              <button type="button" onClick={prev} aria-label="Previous bike">
                ←
              </button>
              <span>
                {String(index + 1).padStart(2, "0")} / {String(bikes.length).padStart(2, "0")}
              </span>
              <button type="button" onClick={next} aria-label="Next bike">
                →
              </button>
            </div>
          )}
        </div>

        <div className="qv-info" key={`qv-info-${bike.id}`}>
          <p className="qv-brand">{bike.brand}</p>
          <h2 className="qv-model">{bike.model}</h2>

          <dl className="qv-specs">
            {bike.variant && (
              <div>
                <dt>Colour</dt>
                <dd>
                  <i style={{ background: bike.accent }} /> {bike.variant}
                </dd>
              </div>
            )}
            {bike.category && (
              <div>
                <dt>Type</dt>
                <dd>{bike.category}</dd>
              </div>
            )}
            <div>
              <dt>Availability</dt>
              <dd className={`qv-status qv-status--${bike.status}`}>
                {bike.status === "sold" ? "Sold" : bike.status === "reserved" ? "Reserved" : "In stock"}
              </dd>
            </div>
            {bike.price && (
              <div>
                <dt>Price</dt>
                <dd>{bike.price}</dd>
              </div>
            )}
          </dl>

          <p className="qv-desc">
            {bike.description ||
              "Message us on WhatsApp for pricing, availability and to arrange a viewing at our Hamilton workshop."}
          </p>

          <div className="qv-actions">
            {bike.status !== "sold" && (
              <a className="qv-btn qv-btn--primary" href={quoteUrl(bike)} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.03c-.24.68-1.42 1.3-1.96 1.38-.5.07-1.13.1-1.83-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.02-2.42c.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.37-.43.5-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.97 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z"
                  />
                </svg>
                Get a Quote on WhatsApp
              </a>
            )}
            <Link className="qv-btn qv-btn--ghost" to="/booknow" onClick={onClose}>
              Book a Visit
            </Link>
            <Link className="qv-btn qv-btn--text" to="/accessories" onClick={onClose}>
              Shop accessories →
            </Link>
          </div>

          <ul className="qv-perks">
            <li>In-house servicing &amp; repairs</li>
            <li>TCD testing &amp; renewal</li>
            <li>Accessories &amp; rider gear</li>
          </ul>
        </div>
      </div>
    </div>,
    document.body
  );
}
