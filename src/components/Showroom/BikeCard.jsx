import { forwardRef, useRef } from "react";
import BikeImage from "./BikeImage.jsx";
import { isCutout, quoteUrl } from "../../lib/inventory.js";
import "./BikeCard.css";

const STATUS_LABEL = { reserved: "Reserved", sold: "Sold" };

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const BikeCard = forwardRef(function BikeCard({ bike, index = 0, onOpen, static: isStatic = false }, ref) {
  const cardRef = useRef(null);
  const cutout = isCutout(bike);
  const unavailable = bike.status === "sold";

  const setRefs = (el) => {
    cardRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  /* Pointer-driven spotlight + 3D tilt: CSS variables, at most once per frame, no re-renders. */
  const frame = useRef(0);
  const pointer = useRef({ x: 0.5, y: 0.5 });

  const apply = () => {
    frame.current = 0;
    const el = cardRef.current;
    if (!el) return;
    const { x, y } = pointer.current;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
    el.style.setProperty("--px", `${(x - 0.5) * 26}px`);
    el.style.setProperty("--py", `${(y - 0.5) * 16}px`);
  };

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    pointer.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    if (!frame.current) frame.current = requestAnimationFrame(apply);
  };

  const handleLeave = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const el = cardRef.current;
    if (!el) return;
    ["--rx", "--ry", "--px", "--py"].forEach((p) => el.style.setProperty(p, "0"));
  };

  const open = () => onOpen?.(bike);

  return (
    <article
      ref={setRefs}
      className={`cm-card ${cutout ? "is-cutout" : "is-photo"} ${unavailable ? "is-sold" : ""}`}
      style={{ "--accent": bike.accent || "#ff1414" }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      data-id={bike.id}
    >
      <div className="cm-card__inner">
        <button
          type="button"
          className="cm-card__hit"
          onClick={open}
          aria-label={`View ${bike.brand} ${bike.model}${bike.variant ? `, ${bike.variant}` : ""}`}
          tabIndex={isStatic ? -1 : 0}
        />

        <div className="cm-card__top">
          <span className="cm-card__index">{String(index + 1).padStart(2, "0")}</span>
          <div className="cm-card__badges">
            {bike.tag && !STATUS_LABEL[bike.status] && <span className="cm-card__tag">{bike.tag}</span>}
            {STATUS_LABEL[bike.status] && (
              <span className={`cm-card__status cm-card__status--${bike.status}`}>{STATUS_LABEL[bike.status]}</span>
            )}
            <span className="cm-card__brand">{bike.brand}</span>
          </div>
        </div>

        <div className="cm-card__stage" aria-hidden="true">
          <span className="cm-card__ghost">{bike.model}</span>
          <span className="cm-card__glow" />
          <span className="cm-card__floor" />
          <div className="cm-card__bike">
            <BikeImage
              bike={bike}
              width={800}
              sizes="(max-width: 640px) 80vw, (max-width: 1100px) 40vw, 380px"
              alt=""
              loading="lazy"
            />
          </div>
        </div>

        <div className="cm-card__bottom">
          <div className="cm-card__meta">
            <p className="cm-card__make">{bike.brand}</p>
            <h3 className="cm-card__model">{bike.model}</h3>
            <p className="cm-card__variant">
              {[bike.variant, bike.category].filter(Boolean).join(" · ")}
              {bike.price && <span className="cm-card__price">{bike.price}</span>}
            </p>
          </div>

          {unavailable ? (
            <span className="cm-card__cta is-disabled">Sold</span>
          ) : (
            <a
              className="cm-card__cta"
              href={quoteUrl(bike)}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={isStatic ? -1 : 0}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="cm-card__cta-label">Get Quote</span>
              <span className="cm-card__cta-icon">
                <ArrowIcon />
              </span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
});

export default BikeCard;
