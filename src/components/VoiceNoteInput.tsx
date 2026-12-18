"use client";

import { Mic, MicOff, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface VoiceNoteInputProps {
  value: string;
  onChange: (next: string) => void;
}

const QUICK_CONTEXT_CHIPS = [
  "Restaurant meal",
  "Cooked in oil",
  "Dressing on the side",
  "Unsweetened",
  "Half portion",
  "Nutrition Facts label",
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceNoteInput({ value, onChange }: VoiceNoteInputProps) {
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestValueRef = useRef(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
    };
  }, []);

  const toggleVoiceCapture = () => {
    setVoiceError(null);

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setInterimText("");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError("Voice dictation is not supported in this browser.");
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let finalTranscript = "";
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalTranscript += text;
          } else {
            interim += text;
          }
        }
        setInterimText(interim);

        if (finalTranscript.trim()) {
          const current = latestValueRef.current.trim();
          const separator = current.length > 0 ? ", " : "";
          onChange(`${current}${separator}${finalTranscript.trim()}`);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed") {
          setVoiceError(
            "Microphone permission denied. Enable mic access in Safari/browser settings."
          );
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setVoiceError(`Voice capture error: ${event.error}`);
        }
        setIsListening(false);
        setInterimText("");
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText("");
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceError("Could not start microphone dictation.");
      setIsListening(false);
    }
  };

  const handleToggleChip = (chip: string) => {
    const trimmed = value.trim();
    const chipLower = chip.toLowerCase();

    if (trimmed.toLowerCase().includes(chipLower)) {
      const parts = trimmed
        .split(",")
        .map((p) => p.trim())
        .filter((p) => p.length > 0 && p.toLowerCase() !== chipLower);
      onChange(parts.join(", "));
      return;
    }

    onChange(trimmed ? `${trimmed}, ${chip}` : chip);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-stone-800">
          Meal Note{" "}
          <span className="font-normal text-stone-400">
            (speak or tap chips)
          </span>
        </span>
        <span className="text-[11px] font-medium text-emerald-700">
          Ground truth (Rule 6)
        </span>
      </div>

      <div className="relative">
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder='Say or type: "Chicken thigh, light olive oil, unsweetened oat latte"'
          className={`w-full resize-none rounded-2xl border bg-stone-50/70 pl-3.5 pr-12 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none transition-colors ${
            isListening
              ? "border-rose-400 ring-2 ring-rose-100 bg-white"
              : "border-stone-200 focus:border-emerald-600"
          }`}
        />

        {speechSupported ? (
          <button
            type="button"
            onClick={toggleVoiceCapture}
            aria-label={isListening ? "Stop voice note" : "Dictate voice note"}
            title={
              isListening
                ? "Tap to stop dictation"
                : "Dictate meal note with microphone"
            }
            className={`absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-xl transition-all ${
              isListening
                ? "bg-rose-600 text-white shadow-sm animate-pulse"
                : "bg-stone-900 text-white hover:bg-emerald-700"
            }`}
          >
            {isListening ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
        ) : (
          <div
            className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-400"
            title="Voice dictation unavailable in this browser"
          >
            <MicOff className="h-4 w-4" />
          </div>
        )}
      </div>

      {isListening && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 text-xs text-rose-800">
          <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
          <span className="font-semibold">Listening…</span>
          {interimText && (
            <span className="truncate italic text-rose-700">
              &ldquo;{interimText}&rdquo;
            </span>
          )}
        </div>
      )}

      {voiceError && (
        <p className="text-[11px] font-medium text-rose-700">{voiceError}</p>
      )}

      {/* One-Tap Context Chips (fast thumb input in noisy restaurants) */}
      <div className="flex flex-wrap gap-1.5 pt-0.5">
        {QUICK_CONTEXT_CHIPS.map((chip) => {
          const active = value.toLowerCase().includes(chip.toLowerCase());
          return (
            <button
              key={chip}
              type="button"
              onClick={() => handleToggleChip(chip)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 hover:bg-white"
              }`}
            >
              {active ? "✓ " : "+ "}
              {chip}
            </button>
          );
        })}
      </div>
    </div>
  );
}
