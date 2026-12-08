import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import BikeCard from "./BikeCard.jsx";
import { prefersReducedMotion, useInView } from "../../lib/motion.js";
import "./Lineup.css";

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

export default function Lineup({ bikes, onOpen }) {
  const [brand, setBrand] = useState("All");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const gridRef = useRef(null);
  const sectionRef = useRef(null);
  const flipState = useRef(null);
  const revealIO = useRef(null);
  const headInView = useInView(sectionRef, { rootMargin: "0px 0px -25% 0px", once: true });

  const brands = useMemo(() => ["All", ...new Set(bikes.map((b) => b.brand))], [bikes]);
  const categories = useMemo(() => ["All", ...new Set(bikes.map((b) => b.category).filter(Boolean))], [bikes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bikes.filter(
      (b) =>
        (brand === "All" || b.brand === brand) &&
        (category === "All" || b.category === category) &&
        (!q || `${b.brand} ${b.model} ${b.variant} ${b.category} ${b.tag}`.toLowerCase().includes(q))
    );
  }, [bikes, brand, category, query]);

  const counts = useMemo(() => {
    const map = {};
    bikes.forEach((b) => {
      map[b.brand] = (map[b.brand] || 0) + 1;
    });
    return map;
  }, [bikes]);

  /* FLIP: remember where every card is before a filter change… */
  const capture = () => {
    const grid = gridRef.current;
    if (!grid) return;
    revealIO.current?.disconnect();
    const rects = new Map();
    grid.querySelectorAll(".cm-card").forEach((el) => {
      el.dataset.reveal = "done";
      rects.set(el.dataset.id, el.getBoundingClientRect());
    });
    flipState.current = rects;
  };

  const update = (fn) => (value) => {
    capture();
    fn(value);
  };

  /* …then glide each card from its old spot to the new one (Web Animations API, no library). */
  useLayoutEffect(() => {
    const rects = flipState.current;
    const grid = gridRef.current;
    if (!rects || !grid) return;
    flipState.current = null;
    if (prefersReducedMotion()) return;
    grid.querySelectorAll(".cm-card").forEach((el, i) => {
      const before = rects.get(el.dataset.id);
      if (before) {
        const now = el.getBoundingClientRect();
        const dx = before.left - now.left;
        const dy = before.top - now.top;
        if (Math.abs(dx) + Math.abs(dy) > 1) {
          el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 650, easing: EASE });
        }
      } else {
        el.animate(
          [
            { opacity: 0, transform: "translateY(30px) scale(0.9)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 550, delay: 120 + i * 30, easing: EASE, fill: "backwards" }
        );
      }
    });
  }, [filtered]);

  /* First reveal: cards rise in, in small staggered batches, as they scroll into view. */
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    // Cards not yet shown (including ones still waiting from a previous run).
    const cards = [...grid.querySelectorAll('.cm-card:not([data-reveal="in"]):not([data-reveal="done"])')];
    cards.forEach((el) => (el.dataset.reveal = "pending"));
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        entries.forEach((e) => {
          const passed = !e.isIntersecting && e.boundingClientRect.bottom < 0; // already scrolled past
          if (!e.isIntersecting && !passed) return;
          e.target.style.setProperty("--reveal-delay", passed ? "0s" : `${i++ * 0.09}s`);
          e.target.dataset.reveal = passed ? "done" : "in";
          io.unobserve(e.target);
        });
        // A fast jump can skip cards entirely — show any that are now above the screen.
        cards.forEach((el) => {
          if (el.dataset.reveal === "pending" && el.getBoundingClientRect().bottom < 0) {
            el.dataset.reveal = "done";
            io.unobserve(el);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    cards.forEach((el) => io.observe(el));
    revealIO.current = io;
    return () => io.disconnect();
  }, [bikes]);

  const reset = () => {
    capture();
    setBrand("All");
    setCategory("All");
    setQuery("");
  };

  return (
    <section className={`lu ${headInView ? "is-in" : ""}`} id="lineup" ref={sectionRef}>
      <div className="lu-wrap">
        <header className="lu-head">
          <div>
            <p className="lu-kicker">
              <span /> Current inventory
            </p>
            <h2 className="lu-title">
              <span className="lu-head-line lu-title-light">
                <span>The</span>
              </span>
              <span className="lu-head-line lu-title-bold">
                <span>Lineup.</span>
              </span>
            </h2>
          </div>

          <div className="lu-stats">
            <div className="lu-stat">
              <strong>{bikes.length}</strong>
              <span>Bikes in stock</span>
            </div>
            {Object.entries(counts).map(([name, n]) => (
              <div className="lu-stat" key={name}>
                <strong>{n}</strong>
                <span>{name}</span>
              </div>
            ))}
          </div>
        </header>

        <div className="lu-toolbar">
          <div className="lu-chips" role="group" aria-label="Filter by brand">
            {brands.map((b) => (
              <button
                key={b}
                type="button"
                className={`lu-chip ${brand === b ? "is-active" : ""}`}
                onClick={() => update(setBrand)(b)}
                aria-pressed={brand === b}
              >
                {b === "All" ? "All bikes" : b}
              </button>
            ))}
            <span className="lu-divider" aria-hidden="true" />
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={`lu-chip lu-chip--soft ${category === c ? "is-active" : ""}`}
                onClick={() => update(setCategory)(c)}
                aria-pressed={category === c}
              >
                {c === "All" ? "Any type" : c}
              </button>
            ))}
          </div>

          <label className="lu-search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search model or colour"
              value={query}
              onChange={(e) => update(setQuery)(e.target.value)}
              aria-label="Search bikes"
            />
          </label>
        </div>

        <p className="lu-result" aria-live="polite">
          Showing <strong>{filtered.length}</strong> of {bikes.length}
        </p>

        <div className="lu-grid" ref={gridRef}>
          {filtered.map((bike) => (
            <BikeCard key={bike.id} bike={bike} index={bikes.indexOf(bike)} onOpen={onOpen} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="lu-empty">
            <p>No bikes match that search.</p>
            <button type="button" className="lu-chip is-active" onClick={reset}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
