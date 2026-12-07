
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Hand,
  BrainCircuit,
  MessageSquareText,
  GraduationCap,
  Accessibility,
  Moon,
  Sun,
  Sparkles,
  ShieldCheck,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Camera,
    title: "Live Sign Recognition",
    description:
      "Use your webcam to recognize supported hand signs and display predictions instantly.",
  },
  {
    icon: MessageSquareText,
    title: "Sentence Builder",
    description:
      "Combine recognized signs into readable text with space, delete and editing controls.",
  },
  {
    icon: GraduationCap,
    title: "Learn Sign Language",
    description:
      "Explore the supported ASL alphabet and practise recognizing individual signs.",
  },
  {
    icon: BrainCircuit,
    title: "AI-Powered Engine",
    description:
      "Built around a MobileNetV2 deep-learning model and a Python prediction API.",
  },
  {
    icon: Accessibility,
    title: "Accessible Experience",
    description:
      "Designed to make sign recognition easier to explore and use through a web interface.",
  },
  {
    icon: ShieldCheck,
    title: "Simple and Interactive",
    description:
      "A clean interface for exploring predictions, understanding results and practising.",
  },
];

export default function Home() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("signbridge-theme");

    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      document.documentElement.dataset.theme = saved;
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";

    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("signbridge-theme", next);
  }

  return (
    <>
      <header className="navbar">
        <div className="container flex items-center justify-between">
          <Link href="/" className="brand">
            <span className="brand-icon">
              <Hand size={23} />
            </span>
            SignBridge
          </Link>

          <nav className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/recognition">Recognition</Link>
            <Link href="/learn">Learn</Link>
            <Link href="/about">About</Link>
          </nav>

          <div className="nav-actions">
            <button
              className="theme-button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <Link href="/recognition" className="btn btn-primary">
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} />
                AI-POWERED ACCESSIBILITY PLATFORM
              </div>

              <h1>
                Breaking barriers.
                <br />
                <span className="gradient-text">
                  Connecting people.
                </span>
              </h1>

              <p className="hero-description">
                SignBridge brings sign language recognition to the web.
                Explore hand-sign recognition, build text from signs,
                and learn the fundamentals of the ASL alphabet.
              </p>

              <div className="hero-buttons">
                <Link href="/recognition" className="btn btn-primary">
                  Try Sign Recognition <ArrowRight size={17} />
                </Link>

                <Link href="/learn" className="btn btn-outline">
                  Explore Learning
                </Link>
              </div>

              <div className="flex flex-wrap gap-6 mt-9 text-sm">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <Zap size={16} className="text-[var(--secondary)]" />
                  AI-powered recognition
                </span>

                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <ShieldCheck size={16} className="text-[var(--secondary)]" />
                  Browser-based experience
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="visual-top">
                <div>
                  <strong>Recognition Preview</strong>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    SignBridge AI interface
                  </p>
                </div>

                <span className="text-xs text-[var(--secondary)]">
                  <span className="live-dot" />
                  Preview
                </span>
              </div>

              <div className="camera-placeholder">
                <div className="camera-symbol">
                  <Hand size={75} strokeWidth={1.3} />
                </div>
              </div>

              <div className="prediction-row">
                <div>
                  <p className="text-xs text-[var(--muted)]">
                    Recognition interface
                  </p>
                  <strong>Ready to get started?</strong>
                </div>

                <div className="prediction-letter">
                  <Camera size={27} />
                </div>
              </div>

              <p className="text-xs text-[var(--muted)] mt-3">
                This is a visual preview. No live prediction is running here.
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">PLATFORM FEATURES</div>

              <h2>
                Everything you need to explore{" "}
                <span className="gradient-text">SignBridge</span>
              </h2>

              <p>
                A unified platform combining AI recognition, interactive
                learning and accessible communication tools.
              </p>
            </div>

            <div className="feature-grid">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div className="feature-card" key={feature.title}>
                    <div className="feature-icon">
                      <Icon size={24} />
                    </div>

                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section bg-[var(--surface)]">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">HOW IT WORKS</div>
              <h2>Three simple steps</h2>
              <p>
                The planned recognition workflow is designed to be
                straightforward and accessible.
              </p>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <div className="step-number">01</div>
                <Camera size={27} className="text-[var(--primary)] mt-4" />
                <h3 className="text-xl font-bold mt-4">Open your camera</h3>
                <p className="text-sm text-[var(--muted)] leading-7 mt-2">
                  Allow camera access and position your hand clearly in view.
                </p>
              </div>

              <div className="step-card">
                <div className="step-number">02</div>
                <BrainCircuit size={27} className="text-[var(--primary)] mt-4" />
                <h3 className="text-xl font-bold mt-4">Recognize a sign</h3>
                <p className="text-sm text-[var(--muted)] leading-7 mt-2">
                  The AI backend processes the image and returns a predicted
                  sign and confidence score.
                </p>
              </div>

              <div className="step-card">
                <div className="step-number">03</div>
                <MessageSquareText size={27} className="text-[var(--primary)] mt-4" />
                <h3 className="text-xl font-bold mt-4">Build your message</h3>
                <p className="text-sm text-[var(--muted)] leading-7 mt-2">
                  Collect recognized letters and use the sentence builder
                  to create text.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-panel">
              <div className="eyebrow">
                <Sparkles size={14} /> START EXPLORING
              </div>

              <h2>
                Communication should have{" "}
                <span className="gradient-text">no barriers.</span>
              </h2>

              <p>
                Explore SignBridge and experience the possibilities of
                AI-assisted sign language recognition.
              </p>

              <Link href="/recognition" className="btn btn-primary">
                Start Recognition <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <Link href="/" className="brand">
            <span className="brand-icon">
              <Hand size={20} />
            </span>
            SignBridge
          </Link>

          <p>
            AI-powered sign language recognition platform.
          </p>

          <p>© 2026 SignBridge. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
