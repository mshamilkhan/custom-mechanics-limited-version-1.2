import "./Navbar.css";
import logo from "../../assets/images/logo.png";

import { useState } from "react";
import { Link } from "react-router-dom";
import { BLOG_URL } from "../../lib/links.js";

const mainLinks = [
  {
    label: "Home",
    path: "/",
  },
  {
    label: "Marketplace",
    path: "/marketplace",
  },
  {
    label: "Accessories",
    path: "/accessories",
  },
  {
    label: "Blogs",
    path: BLOG_URL,
    external: true, // WordPress blog — a separate site, not a React page
  },
];

const serviceLinks = [
  {
    label: "Accident Repair",
    path: "/accidentrepair",
  },
  {
    label: "Bike Battery Replacement",
    path: "/batteryreplacement",
  },
  {
    label: "Brake Repair",
    path: "/brakerepair",
  },
  {
    label: "Carburetor Cleaning & Oil change",
    path: "/carburetorandoil",
  },
  {
    label: "Engine Repair",
    path: "/enginerepair",
  },
  {
    label: "TCD Testing and Renewal",
    path: "/tcdtesting",
  },
];

function HamburgerIcon({ open }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M4 6H20"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        className="hamburger-line"
        style={{
          transform: open
            ? "rotate(45deg) translate(5px, 5px)"
            : "none",
          transformOrigin: "center",
          transition: "transform 0.3s ease",
        }}
      />
      <path
        d="M4 12H20"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        className="hamburger-line"
        style={{
          opacity: open ? 0 : 1,
          transition: "opacity 0.2s ease",
        }}
      />
      <path
        d="M4 18H20"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        className="hamburger-line"
        style={{
          transform: open
            ? "rotate(-45deg) translate(5px, -5px)"
            : "none",
          transformOrigin: "center",
          transition: "transform 0.3s ease",
        }}
      />
    </svg>
  );
}

function NavLinks({
  mobile = false,
  servicesOpen,
  setServicesOpen,
  closeMenus,
}) {
  return (
    <div
      className={`nav-links ${
        mobile
          ? "nav-links-mobile"
          : "nav-links-desktop"
      }`}
    >
      {mainLinks.map((link) =>
        link.external ? (
          <a
            key={link.path}
            href={link.path}
            className="nav-link"
            onClick={closeMenus}
          >
            {link.label}
          </a>
        ) : (
          <Link
            key={link.path}
            to={link.path}
            className="nav-link"
            onClick={closeMenus}
          >
            {link.label}
          </Link>
        )
      )}

      <div className="services-container">
        <button
          type="button"
          className="nav-link"
          onClick={() => {
            if (mobile) {
              setServicesOpen((previous) => !previous);
            }
          }}
        >
          Services
          <span
            className={`chevron-wrapper ${
              mobile && servicesOpen
                ? "chevron-open"
                : ""
            }`}
          >
            <svg
              className="chevron"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        </button>

        <div
          className={`services-dropdown ${
            mobile && servicesOpen
              ? "services-dropdown-mobile-active"
              : ""
          }`}
        >
          {serviceLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="dropdown-link"
              onClick={closeMenus}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] =
    useState(false);

  const closeMenus = () => {
    setMenuOpen(false);
    setServicesOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="logo-wrapper">
          <Link
            to="/"
            className="logo-link"
            onClick={closeMenus}
          >
            <img
              src={logo}
              alt="Custom Mechanics Logo"
              className="logo-img"
            />
          </Link>
        </div>

        <div className="desktop-nav">
          <NavLinks
            servicesOpen={servicesOpen}
            setServicesOpen={setServicesOpen}
            closeMenus={closeMenus}
          />

          <Link
            to="/booknow"
            className="book-now-button"
          >
            Book Now
          </Link>
        </div>

        <div className="mobile-menu-button-container">
          <button
            type="button"
            className="mobile-menu-button"
            aria-label={
              menuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-controls="mobile-menu"
            aria-expanded={menuOpen}
            onClick={() => {
              setMenuOpen((previous) => !previous);

              if (menuOpen) {
                setServicesOpen(false);
              }
            }}
          >
            <HamburgerIcon open={menuOpen} />
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        className={`mobile-menu ${
          menuOpen ? "mobile-menu-open" : ""
        }`}
      >
        <div className="mobile-menu-content">
          <NavLinks
            mobile
            servicesOpen={servicesOpen}
            setServicesOpen={setServicesOpen}
            closeMenus={closeMenus}
          />

          <Link
            to="/booknow"
            className="book-now-button book-now-mobile"
            onClick={closeMenus}
          >
            Book Now
          </Link>
        </div>
      </div>
    </nav>
  );
}