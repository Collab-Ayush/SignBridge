
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Hand,
  LayoutDashboard,
  Camera,
  GraduationCap,
  BrainCircuit,
  Activity,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  Sparkles,
  Home,
  Settings,
  Info,
} from "lucide-react";

type ModelInfo = {
  architecture?: string;
  number_of_classes?: number;
  classes?: string[];
};

export default function Dashboard() {
  const [backendOnline, setBackendOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

useEffect(() => {
  async function checkBackend() {
    // Automatically use the same hostname as the website
    const API_URL =
      process.env.NEXT_PUBLIC_API_URL ||
    `http://${window.location.hostname}:8000`;

    try {
      const healthResponse = await fetch(
        `${API_URL}/health`,
        { cache: "no-store" }
      );

      if (!healthResponse.ok) {
        throw new Error("Backend health check failed");
      }

      const health = await healthResponse.json();

      setBackendOnline(
        health.status === "healthy" &&
        health.model_loaded === true
      );

      if (health.model_loaded) {
        const infoResponse = await fetch(
          `${API_URL}/model-info`,
          { cache: "no-store" }
        );

        if (infoResponse.ok) {
          setModelInfo(await infoResponse.json());
        }
      }
    } catch (error) {
      console.error("Backend connection failed:", error);
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }

  checkBackend();
}, []);

  const cards = [
    {
      title: "Live Recognition",
      description: "Open your camera and recognize hand signs.",
      icon: Camera,
      href: "/recognize",
      color: "text-violet-400",
    },
    {
      title: "Learn ASL",
      description: "Explore the supported alphabet and practise.",
      icon: GraduationCap,
      href: "/learn",
      color: "text-teal-400",
    },
    {
      title: "About SignBridge",
      description: "Explore the technology behind this platform.",
      icon: Info,
      href: "/about",
      color: "text-blue-400",
    },
  ];

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">

      <header className="border-b border-[var(--border)]">
        <div className="container flex h-20 items-center justify-between">
          <Link href="/" className="brand">
            <span className="brand-icon"><Hand size={22} /></span>
            SignBridge
          </Link>

          <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--primary)]">
            <Home size={17} className="inline mr-2" />
            Back to Home
          </Link>
        </div>
      </header>

      <div className="container py-12">

        <div className="flex flex-wrap items-center justify-between gap-5 mb-10">
          <div>
            <div className="eyebrow mb-4">
              <LayoutDashboard size={14} />
              CONTROL CENTER
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight">
              Welcome to <span className="gradient-text">SignBridge</span>
            </h1>

            <p className="text-[var(--muted)] mt-3">
              Your sign language recognition workspace.
            </p>
          </div>

          <Link href="/recognize" className="btn btn-primary">
            Start Recognition <ArrowUpRight size={17} />
          </Link>
        </div>

        {/* Backend status */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex justify-between items-center mb-5">
              <span className="text-sm text-[var(--muted)]">
                AI Backend Status
              </span>
              <Activity className="text-[var(--primary)]" />
            </div>

            <div className="flex items-center gap-3">
              {loading ? (
                <LoaderCircle className="animate-spin text-yellow-400" />
              ) : backendOnline ? (
                <CheckCircle2 className="text-emerald-400" size={27} />
              ) : (
                <XCircle className="text-red-400" size={27} />
              )}

              <div>
                <h2 className="text-xl font-bold">
                  {loading
                    ? "Checking connection..."
                    : backendOnline
                    ? "Connected"
                    : "Disconnected"}
                </h2>

                <p className="text-xs text-[var(--muted)] mt-1">
                  {backendOnline
                    ? "Python API and model are available"
                    : "Check that your FastAPI server is running"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex justify-between items-center mb-5">
              <span className="text-sm text-[var(--muted)]">
                Recognition Engine
              </span>
              <BrainCircuit className="text-[var(--primary)]" />
            </div>

            <h2 className="text-xl font-bold">
              {modelInfo?.architecture || "MobileNetV2"}
            </h2>

            <p className="text-xs text-[var(--muted)] mt-2">
              {modelInfo
                ? `${modelInfo.number_of_classes} output classes configured`
                : "Model information will appear when the API is connected"}
            </p>
          </div>
        </div>

        {/* Model classes */}

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 mb-10">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold">Supported Signs</h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Classes configured in your trained model.
              </p>
            </div>

            <span className="text-sm text-[var(--secondary)]">
              {modelInfo?.number_of_classes ?? 26} classes
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {(modelInfo?.classes || [
              "A", "B", "C", "D", "E", "F", "G", "H",
              "I", "K", "L", "M", "N", "O", "P", "Q",
              "R", "S", "T", "U", "V", "W", "X", "Y",
              "SPACE", "DEL"
            ]).map((letter) => (
              <span
                key={letter}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold"
              >
                {letter}
              </span>
            ))}
          </div>
        </div>

        {/* Feature navigation */}

        <div className="mb-6">
          <h2 className="text-2xl font-bold">Explore SignBridge</h2>
          <p className="text-sm text-[var(--muted)] mt-2">
            Choose what you would like to do next.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                href={card.href}
                key={card.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 hover:border-[var(--primary)] hover:-translate-y-1 transition-all"
              >
                <Icon size={29} className={card.color} />

                <h3 className="text-lg font-bold mt-5">
                  {card.title}
                </h3>

                <p className="text-sm text-[var(--muted)] leading-6 mt-2">
                  {card.description}
                </p>

                <div className="flex items-center gap-2 text-sm text-[var(--primary)] mt-6">
                  Explore <ArrowUpRight size={16} />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Notice */}

        <div className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex gap-4 items-start">
          <Sparkles className="text-[var(--secondary)] shrink-0" />
          <div>
            <h3 className="font-semibold">Welcome to your AI workspace</h3>
            <p className="text-sm text-[var(--muted)] mt-2 leading-6">
              SignBridge currently recognizes isolated signs from its
              configured classes. Sentence-level translation and
              advanced recognition are future improvements.
            </p>
          </div>
        </div>

      </div>
    </main>
  );
}
