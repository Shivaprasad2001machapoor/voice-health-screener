import { useEffect, useRef, useState } from "react";

export function useSpeech({ onFinalTranscript }) {
  const recognitionRef = useRef(null);

  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error(
        "Speech Recognition is not supported by this browser."
      );

      setSupported(false);
      return;
    }

    setSupported(true);

    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-IN";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log("🎤 Microphone started");
      setListening(true);
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];

        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }

      if (interimText) {
        setInterimTranscript(interimText);
      }

      if (finalText.trim()) {
        console.log("🎤 Final transcript:", finalText);

        setInterimTranscript("");

        if (onFinalTranscript) {
          onFinalTranscript(finalText.trim());
        }
      }
    };

    recognition.onerror = (event) => {
      console.error(
        "🎤 Speech recognition error:",
        event.error
      );

      setListening(false);

      if (event.error === "not-allowed") {
        alert(
          "Microphone permission was denied. Please allow microphone access in your browser."
        );
      }
    };

    recognition.onend = () => {
      console.log("🎤 Microphone stopped");
      setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [onFinalTranscript]);

  const startListening = () => {
    if (!recognitionRef.current) {
      console.error(
        "Speech recognition is not available."
      );
      return;
    }

    try {
      setInterimTranscript("");
      recognitionRef.current.start();
    } catch (error) {
      console.error(
        "Could not start microphone:",
        error
      );
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  return {
    supported,
    listening,
    interimTranscript,
    startListening,
    stopListening,
  };
}