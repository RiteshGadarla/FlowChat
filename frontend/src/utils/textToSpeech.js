/**
 * Text-to-speech utility using the browser Web Speech API.
 */

export function speakText(text, callbacks = {}) {
  if (!('speechSynthesis' in window)) {
    console.warn('Speech synthesis is not supported in this browser.');
    callbacks.onError?.(new Error('Speech synthesis not supported'));
    return;
  }

  // Stop any ongoing speech
  window.speechSynthesis.cancel();

  // Basic markdown cleanup to make speech more natural
  const cleanText = text.replace(/[*#_`~]/g, '').trim();
  if (!cleanText) {
    callbacks.onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'en-US';

  // Try to find a good English voice
  const voices = window.speechSynthesis.getVoices();
  const englishVoices = voices.filter(v => v.lang.startsWith('en'));
  
  // Prefer Google US English if available, otherwise just pick an English one
  const preferredVoice = 
    englishVoices.find(v => v.name.includes('Google') || v.name.includes('Natural')) || 
    englishVoices[0];

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  // Bind callbacks
  if (callbacks.onStart) utterance.onstart = callbacks.onStart;
  if (callbacks.onEnd) utterance.onend = callbacks.onEnd;
  if (callbacks.onError) utterance.onerror = callbacks.onError;
  if (callbacks.onPause) utterance.onpause = callbacks.onPause;
  if (callbacks.onResume) utterance.onresume = callbacks.onResume;

  window.speechSynthesis.speak(utterance);
}

export function pauseSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
}

export function stopSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
