// pages/index.js
// Root page — serves the full ClutchIQ SPA.
// Auth state is passed down from _app.js.

import Head from "next/head";
import { useState, useEffect } from "react";
import { useRouter } from "next/router";

// ─── Client-side only import of the full SPA shell ───────────────────────────
// We do a dynamic import so the heavy UI bundle doesn't block SSR
import dynamic from "next/dynamic";

const ClutchIQApp = dynamic(() => import("../components/ClutchIQApp"), {
  ssr: false,
  loading: () => (
    <div style={{
      background: "#080b12", minHeight: "100vh",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", gap: 16,
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: "50%",
        border: "3px solid rgba(56,189,248,0.15)",
        borderTopColor: "#38bdf8",
        animation: "spin .8s linear infinite",
      }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontFamily: "sans-serif", color: "#6b7a99", fontSize: 16 }}>
        Loading ClutchIQ...
      </div>
    </div>
  ),
});

export default function Home({ user, userLoading, setUser, logout }) {
  const router = useRouter();

  // Handle post-checkout redirect (?upgraded=1)
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(false);
  useEffect(() => {
    if (router.query.upgraded === "1") {
      setShowUpgradeBanner(true);
      // Clean the URL without reload
      router.replace("/", undefined, { shallow: true });
      setTimeout(() => setShowUpgradeBanner(false), 5000);
    }
  }, [router.query.upgraded]);

  return (
    <>
      <Head>
        <title>ClutchIQ — Clash Royale Analytics & AI Coaching</title>
        <meta name="description" content="Stop guessing, start climbing. ClutchIQ analyzes your Clash Royale gameplay, explains why you're losing, and gives you an AI coach that actually understands the game." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content="ClutchIQ — Clash Royale Analytics" />
        <meta property="og:description" content="AI-powered performance analysis for serious Clash Royale players." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://clutchiq.gg" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </Head>

      {showUpgradeBanner && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 9999,
          background: "linear-gradient(135deg, #38bdf8, #818cf8)",
          color: "#fff", textAlign: "center", padding: "12px 24px",
          fontFamily: "sans-serif", fontSize: 15, fontWeight: 600,
        }}>
          🎉 Upgrade successful! Your new features are now unlocked.
        </div>
      )}

      <ClutchIQApp
        initialUser={user}
        userLoading={userLoading}
        setUser={setUser}
        logout={logout}
      />
    </>
  );
}
