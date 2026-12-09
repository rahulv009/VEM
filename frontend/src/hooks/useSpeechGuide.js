import { useCallback, useEffect, useState } from 'react';

export function useSpeechGuide() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);

  const stopSpeaking = useCallback(() => {
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [supported]);

  const toggleSpeakStall = useCallback(
    (stall) => {
      if (!supported || !stall) return;
      if (isSpeaking) {
        stopSpeaking();
        return;
      }

      window.speechSynthesis.cancel();
      const text = `${stall.name}. ${stall.category}. ${stall.overview}`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.92;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [supported, isSpeaking, stopSpeaking]
  );

  useEffect(() => {
    window.addEventListener('blur', stopSpeaking);
    return () => {
      window.removeEventListener('blur', stopSpeaking);
      stopSpeaking();
    };
  }, [stopSpeaking]);

  return { supported, isSpeaking, toggleSpeakStall, stopSpeaking };
}
