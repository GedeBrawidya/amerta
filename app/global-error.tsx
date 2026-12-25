"use client";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F7F3EC",
          color: "#092119",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <main
          style={{
            maxWidth: "480px",
            width: "100%",
            backgroundColor: "#FFFFFF",
            border: "1px solid #DDD2C1",
            borderRadius: "24px",
            padding: "36px 28px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "11px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#A27A41",
              fontWeight: 600,
              margin: 0,
            }}
          >
            By Elve · Gangguan Sistem
          </p>
          <h1
            style={{
              fontSize: "26px",
              fontWeight: 600,
              marginTop: "12px",
              marginBottom: "10px",
            }}
          >
            Terjadi kendala tak terduga.
          </h1>
          <p
            style={{
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#5B6B58",
              margin: 0,
            }}
          >
            Mohon muat ulang halaman ini. Jika kendala berlanjut, silakan coba
            beberapa saat lagi.
          </p>
          {error.digest ? (
            <p
              style={{
                fontSize: "11px",
                color: "#8C9889",
                marginTop: "10px",
              }}
            >
              Ref: {error.digest}
            </p>
          ) : null}
          <div
            style={{
              marginTop: "24px",
              display: "flex",
              gap: "10px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                backgroundColor: "#1C4D3C",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "999px",
                padding: "12px 24px",
                fontSize: "12px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Muat Ulang
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                backgroundColor: "#F7F3EC",
                color: "#092119",
                border: "1px solid #DDD2C1",
                borderRadius: "999px",
                padding: "12px 24px",
                fontSize: "12px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                textDecoration: "none",
              }}
            >
              Ke Beranda
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
