/* Danish read-aloud, from the voice already on the device.

   Most people sitting this test are reading Danish as a second language
   against a clock, and hearing a sentence is often what makes it land. The
   browser's own speech synthesis needs no download, no account and no network,
   so it fits the rule that the site calls nothing outside itself.

   Only a Danish voice is used. Danish read by an English voice is worse than
   silence, so without one the button never appears. */
export function createSpeech() {
  const synth = globalThis.speechSynthesis;
  let voice = null;
  let speaking = null;
  const listeners = new Set();

  const pick = () => {
    const voices = synth?.getVoices() ?? [];
    voice = voices.find((item) => item.lang?.toLowerCase() === 'da-dk' && item.localService)
      ?? voices.find((item) => item.lang?.toLowerCase().startsWith('da'))
      ?? null;
    listeners.forEach((listener) => listener());
  };

  if (synth) {
    pick();
    synth.addEventListener?.('voiceschanged', pick);
  }

  const stop = () => {
    if (!synth) return;
    speaking = null;
    synth.cancel();
    listeners.forEach((listener) => listener());
  };

  /** Speak a list of passages in order; calling again with the same key stops. */
  const speak = (parts, key) => {
    if (!voice) return;
    if (speaking === key) return stop();
    synth.cancel();
    speaking = key;
    const lines = parts.map((part) => String(part ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    lines.forEach((line, index) => {
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      // A little under conversational speed: this is for following along.
      utterance.rate = 0.92;
      if (index === lines.length - 1) {
        utterance.onend = () => {
          if (speaking === key) speaking = null;
          listeners.forEach((listener) => listener());
        };
      }
      synth.speak(utterance);
    });
    listeners.forEach((listener) => listener());
  };

  return {
    available: () => Boolean(voice),
    speaking: (key) => speaking === key,
    speak,
    stop,
    onChange: (listener) => listeners.add(listener),
  };
}

/** Text as a listener should hear it: no markup, no source furniture. */
export const plain = (html) => {
  const box = document.createElement('div');
  box.innerHTML = html;
  return box.textContent ?? '';
};
