import { useCallback, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar.jsx";
import WhatsApp from "../../components/WhatsApp/WhatsApp.jsx";
import Footer from "../../components/Footer/Footer.jsx";
import ShowroomHero from "../../components/Showroom/ShowroomHero.jsx";
import Lineup from "../../components/Showroom/Lineup.jsx";
import QuickView from "../../components/Showroom/QuickView.jsx";
import { useInventory, WHATSAPP_NUMBER } from "../../lib/inventory.js";
import { useInView } from "../../lib/motion.js";
import "./Marketplace.css";

const TICKER = ["Honda", "Yamaha", "In stock now", "Ready to ride", "Hamilton, Bermuda", "Servicing in-house"];

const AFTER_SALE = [
  {
    no: "01",
    title: "TCD Testing & Renewal",
    text: "Get your new ride tested and road-legal with us.",
    to: "/tcdtesting",
  },
  {
    no: "02",
    title: "Accessories & Gear",
    text: "Helmets, locks, covers and upgrades to match.",
    to: "/accessories",
  },
  {
    no: "03",
    title: "Servicing & Repairs",
    text: "Oil changes, brakes, engines — all under one roof.",
    to: "/enginerepair",
  },
];

export default function Marketplace() {
  const { items } = useInventory();
  const [params, setParams] = useSearchParams();
  const tickerRef = useRef(null);
  const tickerVisible = useInView(tickerRef, { rootMargin: "100px" });

  const featured = useMemo(() => {
    const picks = items.filter((b) => b.featured && b.status !== "sold");
    return (picks.length ? picks : items).slice(0, 8);
  }, [items]);

  const openId = params.get("bike");
  const openBike = useMemo(() => items.find((b) => b.id === openId) || null, [items, openId]);

  const open = useCallback(
    (bike) => {
      const next = new URLSearchParams(params);
      next.set("bike", bike.id);
      setParams(next, { replace: !!openId, preventScrollReset: true });
    },
    [params, setParams, openId]
  );

  const close = useCallback(() => {
    const next = new URLSearchParams(params);
    next.delete("bike");
    setParams(next, { replace: true, preventScrollReset: true });
  }, [params, setParams]);

  return (
    <>
      <Navbar />

      <main className="mp">
        <ShowroomHero bikes={featured} total={items.length} onOpen={open} />

        {/* <div className={`mp-ticker ${tickerVisible ? "" : "is-paused"}`} aria-hidden="true" ref={tickerRef}>
          <div className="mp-ticker-band mp-ticker-band--red">
            <div className="mp-ticker-track">
              {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => (
                <span key={i}>
                  {t} <b>✦</b>
                </span>
              ))}
            </div>
          </div>
          <div className="mp-ticker-band mp-ticker-band--dark">
            <div className="mp-ticker-track mp-ticker-track--reverse">
              {[...items, ...items].map((b, i) => (
                <span key={i}>
                  {b.brand} {b.model} <b>/</b>
                </span>
              ))}
            </div>
          </div>
        </div> */}

        <Lineup bikes={items} onOpen={open} />

        <section className="mp-after">
          <div className="mp-after-wrap">
            <div className="mp-after-head">
              <p className="mp-kicker">
                <span /> After you ride away
              </p>
              <h2>
                <span className="mp-light">We keep it</span>
                <span className="mp-bold">running.</span>
              </h2>
            </div>

            <div className="mp-after-grid">
              {AFTER_SALE.map((s) => (
                <Link key={s.no} to={s.to} className="mp-after-card">
                  <span className="mp-after-no">{s.no}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <span className="mp-after-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mp-cta">
          <div className="mp-cta-inner">
            <h2>
              Can&apos;t see <em>your</em> bike?
            </h2>
            <p>Tell us the model and colour you&apos;re after — our team will get back to you on WhatsApp.</p>
            <div className="mp-cta-actions">
              <a
                className="mp-cta-btn mp-cta-btn--light"
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  "Hello Custom Mechanics, I'm looking for a bike that isn't listed on the marketplace."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Message us on WhatsApp
              </a>
              <a className="mp-cta-btn mp-cta-btn--outline" href="tel:+14415055053">
                Call 441.505.5053
              </a>
            </div>
          </div>
        </section>
      </main>

      <QuickView bike={openBike} bikes={items} onClose={close} onNavigate={open} />

      <WhatsApp />
      <Footer />
    </>
  );
}
