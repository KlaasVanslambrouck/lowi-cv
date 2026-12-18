"use client";

// Laatste vangnet: een fout in een root layout zelf. Vervangt het hele
// document, dus eigen <html>/<body> en enkel inline stijl (geen CSS-modules,
// geen fonts, geen providers). De gewone foutpagina is components/RouteError.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="nl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          background: "#f4ecda",
          color: "#1d3f4e",
          fontFamily: '"Trebuchet MS", system-ui, sans-serif',
          lineHeight: 1.55,
        }}
      >
        <main style={{ maxWidth: "34rem" }}>
          <title>Er ging iets mis | Klaas Vanslambrouck</title>
          <h1 style={{ margin: "0 0 12px", fontFamily: "Georgia, serif", fontSize: "2rem", lineHeight: 1.1 }}>
            Er ging iets mis.
          </h1>
          <p style={{ margin: "0 0 6px" }}>Deze pagina kon niet laden. Probeer het opnieuw.</p>
          <p style={{ margin: "0 0 22px" }} lang="en">
            Something went wrong. This page could not load. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              minHeight: "52px",
              padding: "0 26px",
              border: "none",
              borderRadius: "6px",
              background: "#c9461f",
              boxShadow: "4px 4px 0 #1d3f4e",
              color: "#fff",
              font: "inherit",
              fontWeight: 700,
              letterSpacing: "0.1rem",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Opnieuw proberen <span lang="en">/ Try again</span>
          </button>
          <p style={{ margin: "22px 0 0" }}>
            <a href="mailto:hello@klaasvanslambrouck.dev" style={{ color: "inherit" }}>
              hello@klaasvanslambrouck.dev
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
