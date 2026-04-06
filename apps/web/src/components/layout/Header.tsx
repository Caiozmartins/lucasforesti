const links = [
  { href: "#manifesto", label: "Manifesto" },
  { href: "#chapters", label: "Chapters" },
  { href: "#season", label: "Season" },
  { href: "#on-track", label: "On Track" },
  { href: "#off-track", label: "Off Track" },
  { href: "#partners", label: "Parceiros" }
];

export function Header() {
  return (
    <header className="site-header">
      <a className="brand-mark" href="#top">
        <span>Lucas</span>
        <span>Foresti</span>
      </a>

      <nav className="site-nav" aria-label="Primaria">
        {links.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>

      <a className="header-cta" href="#partners">
        Business
      </a>
    </header>
  );
}
