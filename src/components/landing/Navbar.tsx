import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { trackLead, trackCustom } from "@/lib/pixel";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    // Initial check
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  return (
    <header
      id="main-header"
      className={`main-header landing-theme ${scrolled ? "scrolled" : ""}`}
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        borderBottom: "1px solid var(--panel-border)",
        backgroundColor: scrolled ? "rgba(255, 255, 255, 0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(16px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(16px)" : "none",
      }}
    >
      <div
        className="container header-container"
        style={{
          display: "flex",
          height: scrolled ? "60px" : "74px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link to="/" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-md)",
              background: "linear-gradient(135deg, var(--primary-color), var(--primary-hover))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              color: "white",
              fontSize: "1.15rem",
              fontFamily: "var(--font-display)",
            }}
          >
            R
          </div>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "1.25rem",
              letterSpacing: "-0.03em",
              color: "var(--fg-color)",
            }}
          >
            Recebify <span style={{ color: "var(--primary-hover)" }}>Pay</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          className="desktop-nav"
          style={{
            display: "none",
            gap: "28px",
            fontWeight: 500,
            fontSize: "0.9rem",
          }}
        >
          <a
            href="#beneficios"
            style={{ color: "var(--fg-muted)" }}
          >
            Benefícios
          </a>
          <a
            href="#como-funciona"
            style={{ color: "var(--fg-muted)" }}
          >
            Como Funciona
          </a>
          <a
            href="#recursos"
            onClick={() =>
              trackCustom("ViewContent", {
                content_name: "Funcionalidades",
                content_category: "Recursos",
              })
            }
            style={{ color: "var(--fg-muted)" }}
          >
            Recursos
          </a>
          <a
            href="#calculadora"
            style={{ color: "var(--fg-muted)" }}
          >
            Simulador
          </a>
          <a
            href="#planos"
            onClick={() =>
              trackCustom("ViewContent", {
                content_name: "Página de Preços",
                content_category: "Preços",
              })
            }
            style={{ color: "var(--fg-muted)" }}
          >
            Planos
          </a>
        </nav>

        {/* Header Actions */}
        <div
          className="header-actions"
          style={{ display: "flex", gap: "12px", alignItems: "center" }}
        >
          <Link to="/login" className="btn btn-ghost btn-sm">
            Entrar
          </Link>
          <Link
            to="/cadastro"
            onClick={() => trackLead({ content_name: "Nav CTA Teste Grátis" })}
            className="btn btn-primary btn-sm"
          >
            Criar conta
          </Link>
        </div>

        {/* Hamburger button for mobile */}
        <button
          className="mobile-menu-btn"
          onClick={toggleMobileMenu}
          aria-label="Menu de Navegação"
          style={{
            display: "none",
            background: "transparent",
            border: 0,
            cursor: "pointer",
            color: "var(--fg-color)",
            padding: "4px",
          }}
        >
          <svg
            style={{ width: "24px", height: "24px" }}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </div>

      {/* MOBILE MENU DROPDOWN */}
      {isMobileMenuOpen && (
        <div
          id="mobile-menu"
          style={{
            display: "block",
            background: "var(--bg-white)",
            borderBottom: "1px solid var(--panel-border)",
            padding: "16px 20px",
            position: "absolute",
            top: scrolled ? "60px" : "74px",
            left: 0,
            right: 0,
            zIndex: 99,
            boxShadow: "var(--shadow-md)",
          }}
        >
          <nav
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              fontWeight: 500,
              fontSize: "0.95rem",
              marginBottom: "20px",
            }}
          >
            <a
              href="#beneficios"
              style={{ color: "var(--fg-muted)" }}
              onClick={toggleMobileMenu}
            >
              Benefícios
            </a>
            <a
              href="#como-funciona"
              style={{ color: "var(--fg-muted)" }}
              onClick={toggleMobileMenu}
            >
              Como Funciona
            </a>
            <a
              href="#recursos"
              style={{ color: "var(--fg-muted)" }}
              onClick={() => {
                toggleMobileMenu();
                trackCustom("ViewContent", {
                  content_name: "Funcionalidades",
                  content_category: "Recursos",
                });
              }}
            >
              Recursos
            </a>
            <a
              href="#calculadora"
              style={{ color: "var(--fg-muted)" }}
              onClick={toggleMobileMenu}
            >
              Simulador
            </a>
            <a
              href="#planos"
              style={{ color: "var(--fg-muted)" }}
              onClick={() => {
                toggleMobileMenu();
                trackCustom("ViewContent", {
                  content_name: "Página de Preços",
                  content_category: "Preços",
                });
              }}
            >
              Planos
            </a>
          </nav>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <Link
              to="/login"
              className="btn btn-secondary"
              style={{ width: "100%", textAlign: "center" }}
              onClick={toggleMobileMenu}
            >
              Entrar
            </Link>
            <Link
              to="/cadastro"
              onClick={() => {
                toggleMobileMenu();
                trackLead({ content_name: "Nav CTA Teste Grátis" });
              }}
              className="btn btn-primary"
              style={{ width: "100%", textAlign: "center" }}
            >
              Criar conta
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
