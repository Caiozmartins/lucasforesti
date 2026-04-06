const socials = [
  { href: "https://www.instagram.com", label: "Instagram" },
  { href: "https://www.youtube.com", label: "YouTube" },
  { href: "https://www.tiktok.com", label: "TikTok" }
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <p className="footer-eyebrow">Lucas Foresti</p>
        <p className="footer-copy">
          Performance on track. Presenca de marca fora da pista.
        </p>
      </div>

      <div className="footer-links">
        {socials.map((social) => (
          <a key={social.label} href={social.href} target="_blank" rel="noreferrer">
            {social.label}
          </a>
        ))}
      </div>
    </footer>
  );
}
