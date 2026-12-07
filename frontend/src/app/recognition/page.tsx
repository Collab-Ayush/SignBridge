
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type TopPrediction = {
  label: string;
  confidence: number;
};

type PredictionResponse = {
  status: string;
  prediction: string;
  confidence: number;
  accepted: boolean;
  display_prediction: string;
  top_predictions: TopPrediction[];
};

type HistoryItem = {
  id: number;
  label: string;
  confidence: number;
  time: string;
};

export default function RecognitionPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [apiStatus, setApiStatus] = useState("Checking...");
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [sentence, setSentence] = useState("");
  const [speechStatus, setSpeechStatus] = useState<
    "idle" | "speaking" | "paused"
  >("idle");
  const [speechRate, setSpeechRate] = useState(1);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // New: prediction waiting for user confirmation
  const [pendingLabel, setPendingLabel] = useState("");

  const API_URL =
    typeof window !== "undefined"
      ? process.env.NEXT_PUBLIC_API_URL ||
      `http://${window.location.hostname}:8000`
      : "http://localhost:8000";

  // Check backend connection
  useEffect(() => {
    const controller = new AbortController();

    async function checkBackend() {
      try {
        const response = await fetch(`${API_URL}/health`, {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Backend unavailable");

        const data = await response.json();

        setApiStatus(
          data.model_loaded ? "Connected" : "Model not loaded"
        );
      } catch {
        if (!controller.signal.aborted) {
          setApiStatus("Disconnected");
        }
      }
    }

    checkBackend();

    return () => controller.abort();
  }, [API_URL]);

  // Stop camera when leaving the page
  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Start webcam
  async function startCamera() {
    setCameraError("");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access requires HTTPS or localhost. Open SignBridge on localhost to test."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraActive(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to access camera";

      setCameraError(message);
    }
  }

  // Capture image and send to FastAPI
  async function captureAndPredict() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !video.videoWidth) {
      setCameraError("Camera is not ready. Please start the camera again.");
      return;
    }

    if (loading) return;

    setLoading(true);
    setCameraError("");

    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");

      if (!context) throw new Error("Unable to capture camera image");

      // Mirror the preview in the captured frame.
      // Backend preprocessing also applies its own mirror operation.
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (imageBlob) => {
            if (imageBlob) resolve(imageBlob);
            else reject(new Error("Image capture failed"));
          },
          "image/jpeg",
          0.90
        );
      });

      const formData = new FormData();
      formData.append("file", blob, "signbridge-capture.jpg");

      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Prediction request failed");
      }

      const prediction = data as PredictionResponse;
      setResult(prediction);
      setPendingLabel(prediction.prediction);
    } catch (error) {
      setCameraError(
        error instanceof Error ? error.message : "Prediction failed"
      );
    } finally {
      setLoading(false);
    }
  }
  function confirmPrediction() {
    if (!pendingLabel || !result) return;

    const label = pendingLabel;

    // Handle special model classes
    if (label === "SPACE") {
      setSentence((previous) => previous + " ");
    } else if (label === "DEL") {
      setSentence((previous) => previous.slice(0, -1));
    } else {
      setSentence((previous) => previous + label);
    }

    setHistory((previous) => [
      {
        id: Date.now(),
        label,
        confidence: result.confidence,
        time: new Date().toLocaleTimeString(),
      },
      ...previous,
    ].slice(0, 10));

    setPendingLabel("");
  }

  function rejectPrediction() {
    setPendingLabel("");
  }

  const SIGN_CLASSES = [
    "A", "B", "C", "D", "DEL", "E", "F", "G", "H", "I",
    "K", "L", "M", "N", "O", "P", "Q", "R", "S",
    "SPACE", "T", "U", "V", "W", "X", "Y",
  ];

  function speakSentence() {
    if (!sentence.trim()) {
      alert("Please build a sentence before speaking.");
      return;
    }

    if (!("speechSynthesis" in window)) {
      alert("Text-to-Speech is not supported in this browser.");
      return;
    }

    const synth = window.speechSynthesis;

    // Stop any speech that is currently playing
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(sentence);

    // Preferred language: English (India)
    utterance.lang = "en-IN";
    utterance.rate = speechRate;
    utterance.pitch = 1;
    utterance.volume = 1;

    // Prefer the browser's default voice for English (India).
    // If unavailable, fall back to another English voice,
    // then the browser's default voice.
    const voices = synth.getVoices();

    const indianEnglishVoice = voices.find(
      (voice) =>
        voice.default &&
        voice.lang.toLowerCase() === "en-in"
    );

    const anyIndianEnglishVoice = voices.find(
      (voice) => voice.lang.toLowerCase() === "en-in"
    );

    const anyEnglishVoice = voices.find(
      (voice) => voice.lang.toLowerCase().startsWith("en")
    );

    const defaultVoice = voices.find(
      (voice) => voice.default
    );

    utterance.voice =
      indianEnglishVoice ||
      anyIndianEnglishVoice ||
      anyEnglishVoice ||
      defaultVoice ||
      null;

    utterance.onstart = () => {
      setSpeechStatus("speaking");
    };

    utterance.onend = () => {
      setSpeechStatus("idle");
    };

    utterance.onerror = () => {
      setSpeechStatus("idle");
    };

    synth.speak(utterance);
  }

  function pauseSpeech() {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setSpeechStatus("paused");
    }
  }

  function resumeSpeech() {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setSpeechStatus("speaking");
    }
  }

  function stopSpeech() {
    window.speechSynthesis.cancel();
    setSpeechStatus("idle");
  }

  function clearSentence() {
    setSentence("");
  }

  function deleteLastCharacter() {
    setSentence((previous) => previous.slice(0, -1));
  }

  async function copySentence() {
    if (!sentence) return;

    try {
      await navigator.clipboard.writeText(sentence);
      alert("Sentence copied successfully!");
    } catch {
      setCameraError("Unable to copy text. Check browser clipboard permissions.");
    }
  }

  return (
    <main className="min-h-screen bg-[#090b16] text-white">

      {/* Header */}
      <header className="border-b border-white/10 px-6 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <a href="/" className="text-2xl font-extrabold tracking-tight">
            <span className="mr-2 text-3xl">✋</span>
            SignBridge
          </a>

          <a
            href="/dashboard"
            className="rounded-xl border border-white/10 px-5 py-2 text-sm text-slate-300 hover:bg-white/10"
          >
            ← Dashboard
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-6 py-10">

        {/* Page heading */}
        <section>
          <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-sm font-semibold text-teal-300">
            AI RECOGNITION WORKSPACE
          </span>

          <h1 className="mt-6 text-4xl font-extrabold">
            Live Sign Recognition
          </h1>

          <p className="mt-3 text-slate-400">
            Capture your hand signs and convert them into text using SignBridge AI.
          </p>
        </section>

        {/* Status cards */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#121526] p-5">
            <p className="text-sm text-slate-400">AI Backend Status</p>

            <p className={`mt-3 text-xl font-bold ${apiStatus === "Connected" ? "text-emerald-400" : "text-amber-400"
              }`}>
              ● {apiStatus}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              FastAPI and prediction model availability
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121526] p-5">
            <p className="text-sm text-slate-400">Recognition Model</p>
            <p className="mt-3 text-xl font-bold text-violet-300">
              MobileNetV2
            </p>
            <p className="mt-1 text-sm text-slate-400">
              26 supported output classes
            </p>
          </div>
        </section>

        {/* Main recognition area */}
        <section className="grid items-start gap-6 lg:grid-cols-5">

          {/* Camera */}
          <div className="space-y-4 lg:col-span-3">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#121526]">

              <div className="flex items-center justify-between border-b border-white/10 p-5">
                <div>
                  <h2 className="text-lg font-bold">Camera Preview</h2>
                  <p className="text-sm text-slate-400">
                    Position your hand inside the camera view
                  </p>
                </div>

                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cameraActive
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-slate-700 text-slate-300"
                  }`}>
                  {cameraActive ? "● Camera Active" : "● Camera Off"}
                </span>
              </div>

              <div className="relative flex aspect-video items-center justify-center bg-[#080a13]">

                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${cameraActive ? "block -scale-x-100" : "hidden"
                    }`}
                />

                {!cameraActive && (
                  <div className="text-center">
                    <div className="text-7xl">✋</div>
                    <p className="mt-4 text-slate-400">
                      Camera preview will appear here
                    </p>
                  </div>
                )}

                <canvas ref={canvasRef} className="hidden" />
              </div>

              <div className="flex flex-wrap gap-3 p-5">
                {!cameraActive ? (
                  <button
                    onClick={startCamera}
                    className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 px-6 py-3 font-semibold hover:opacity-90"
                  >
                    Start Camera
                  </button>
                ) : (
                  <>
                    <button
                      onClick={captureAndPredict}
                      disabled={loading || apiStatus !== "Connected"}
                      className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 px-6 py-3 font-semibold hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? "Processing..." : "Capture & Recognize"}
                    </button>

                    <button
                      onClick={stopCamera}
                      className="rounded-xl border border-white/15 px-6 py-3 font-semibold hover:bg-white/10"
                    >
                      Stop Camera
                    </button>
                  </>
                )}
              </div>
            </div>

            {cameraError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {cameraError}
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-[#121526] p-5">
              <h3 className="font-bold">How to use recognition</h3>

              <ol className="mt-4 list-inside list-decimal space-y-2 text-sm text-slate-400">
                <li>Start your camera and allow browser permission.</li>
                <li>Position your hand clearly in the camera view.</li>
                <li>Hold one alphabet sign steady.</li>
                <li>Click Capture & Recognize.</li>
                <li>Review the prediction before making the next sign.</li>
              </ol>

              <p className="mt-4 text-xs text-amber-300">
                Predictions below 60% confidence are marked uncertain and are not added to your sentence.
              </p>
            </div>
          </div>

          {/* Prediction panel */}
          <div className="space-y-5 lg:col-span-2">

            <div className="rounded-2xl border border-white/10 bg-[#121526] p-6">
              <h2 className="text-lg font-bold">Latest Prediction</h2>

              <div className="mt-6 flex min-h-36 flex-col items-center justify-center rounded-xl bg-[#090b16] p-5 text-center">

                {result ? (
                  <>
                    <span className="text-6xl font-extrabold text-violet-400">
                      {result.display_prediction}
                    </span>

                    <p className="mt-3 text-sm text-slate-400">
                      {result.accepted
                        ? `Recognized as ${result.prediction}`
                        : `Predicted ${result.prediction}, but confidence is too low`}
                    </p>
                  </>
                ) : (
                  <>
                    <span className="text-5xl text-slate-600">?</span>
                    <p className="mt-3 text-sm text-slate-400">
                      No prediction yet
                    </p>
                  </>
                )}
              </div>

              {result && (
                <>
                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-sm text-slate-400">Confidence</span>
                    <span className="font-bold text-teal-300">
                      {(result.confidence * 100).toFixed(2)}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-400"
                      style={{
                        width: `${Math.min(result.confidence * 100, 100)}%`,
                      }}
                    />
                  </div>

                  <p className={`mt-4 text-sm font-semibold ${result.accepted ? "text-emerald-400" : "text-amber-400"
                    }`}>
                    {result.accepted
                      ? "✓ Prediction accepted"
                      : "⚠ Low confidence — not added to sentence"}
                  </p>

                  {/* Manual Prediction Review */}
                  <div className="mt-6 rounded-xl border border-slate-700 bg-slate-800 p-4">
                    <h3 className="text-sm font-semibold text-white">
                      Review Your Prediction
                    </h3>

                    <p className="mt-2 text-sm text-slate-400">
                      Confirm or correct the detected sign before adding it to your sentence.
                    </p>

                    <select
                      value={pendingLabel}
                      onChange={(e) => setPendingLabel(e.target.value)}
                      className="mt-4 w-full rounded-lg border border-slate-600 bg-slate-900 p-3 text-white"
                    >
                      <option value="">Select or correct the sign</option>
                      {SIGN_CLASSES.map((sign) => (
                        <option key={sign} value={sign}>
                          {sign === "SPACE" ? "SPACE - Add space" :
                            sign === "DEL" ? "DEL - Delete last character" : sign}
                        </option>
                      ))}
                    </select>

                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={confirmPrediction}
                        disabled={!pendingLabel}
                        className="rounded-lg bg-emerald-600 px-5 py-2 text-sm text-white disabled:opacity-40"
                      >
                        Confirm
                      </button>

                      <button
                        onClick={rejectPrediction}
                        disabled={!pendingLabel}
                        className="rounded-lg bg-red-600 px-5 py-2 text-sm text-white disabled:opacity-40"
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h3 className="text-sm font-semibold">Top 3 Predictions</h3>

                    <div className="mt-3 space-y-3">
                      {result.top_predictions.map((item, index) => (
                        <div
                          key={`${item.label}-${index}`}
                          className="flex items-center justify-between rounded-lg bg-[#090b16] p-3"
                        >
                          <span className="font-bold text-violet-300">
                            {item.label}
                          </span>

                          <span className="text-sm text-slate-400">
                            {(item.confidence * 100).toFixed(2)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sentence builder */}
            <div className="rounded-2xl border border-white/10 bg-[#121526] p-6">
              <h2 className="text-lg font-bold">Sentence Builder</h2>

              <div className="mt-4 min-h-24 break-words rounded-xl border border-white/10 bg-[#090b16] p-4 text-lg">
                {sentence || (
                  <span className="text-sm text-slate-500">
                    Your recognized text will appear here...
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSentence((previous) => previous + " ")}
                  className="rounded-lg border border-white/10 py-2 text-sm hover:bg-white/10"
                >
                  + SPACE
                </button>

                <button
                  onClick={deleteLastCharacter}
                  className="rounded-lg border border-white/10 py-2 text-sm hover:bg-white/10"
                >
                  DEL
                </button>

                <button
                  onClick={copySentence}
                  disabled={!sentence}
                  className="rounded-lg bg-violet-600 py-2 text-sm font-semibold hover:bg-violet-500 disabled:opacity-40"
                >
                  Copy Text
                </button>

                <button
                  onClick={clearSentence}
                  className="rounded-lg border border-red-500/30 py-2 text-sm text-red-300 hover:bg-red-500/10"
                >
                  Clear
                </button>

                {/* Text-to-Speech Controls */}
                <div className="mt-5 border-t border-slate-700 pt-5">
                  <h3 className="text-lg font-semibold text-white">
                    Text-to-Speech
                  </h3>

                  <p className="mt-1 text-sm text-slate-400">
                    Convert your sentence into spoken English.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      onClick={speakSentence}
                      disabled={!sentence.trim()}
                      className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
                    >
                      🔊 Speak
                    </button>

                    <button
                      onClick={pauseSpeech}
                      disabled={speechStatus !== "speaking"}
                      className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
                    >
                      ⏸ Pause
                    </button>

                    <button
                      onClick={resumeSpeech}
                      disabled={speechStatus !== "paused"}
                      className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
                    >
                      ▶ Resume
                    </button>

                    <button
                      onClick={stopSpeech}
                      disabled={speechStatus === "idle"}
                      className="rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
                    >
                      ⏹ Stop
                    </button>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between">
                      <label className="text-sm text-slate-300">
                        Speech Speed
                      </label>

                      <span className="text-sm font-semibold text-violet-300">
                        {speechRate.toFixed(1)}x
                      </span>
                    </div>

                    <input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={speechRate}
                      onChange={(e) => setSpeechRate(Number(e.target.value))}
                      className="mt-3 w-full accent-violet-500"
                    />

                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Slow</span>
                      <span>Normal</span>
                      <span>Fast</span>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    Speech status: {speechStatus}
                  </p>
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* History */}
        <section className="rounded-2xl border border-white/10 bg-[#121526] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Recognition History</h2>
            <button
              onClick={() => setHistory([])}
              className="text-sm text-slate-400 hover:text-white"
            >
              Clear History
            </button>
          </div>

          {history.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No recognized signs yet. Start capturing signs to see your history.
            </p>
          ) : (
            <div className="mt-5 space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl bg-[#090b16] p-4"
                >
                  <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/15 text-lg font-bold text-violet-300">
                      {item.label}
                    </span>

                    <div>
                      <p className="font-semibold">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.time}</p>
                    </div>
                  </div>

                  <span className="text-sm text-teal-300">
                    {(item.confidence * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-white/10 py-6 text-center text-sm text-slate-500">
          SignBridge AI · Powered by MobileNetV2
        </footer>

      </div>
    </main>
  );
}
