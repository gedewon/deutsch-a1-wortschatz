# Deutsch A1 – Wortschatz

A small, offline-capable PWA for learning every word of the **Goethe-Zertifikat A1 / Start Deutsch 1** word list (816 entries in 29 topics).

**Live:** https://gedewon.github.io/deutsch-a1-wortschatz/

## Features
- All words grouped by topic, with English meaning, plural and colour-coded articles (der · die · das)
- Pronunciation: tap the speaker (normal or slow) — uses your device's German text-to-speech voice — plus an IPA hint
- Swipeable flashcards (right = I know it, left = repeat)
- A quiz for every topic: meaning, reverse, listening, article and spelling questions, with hearts, combos, XP and stars
- **der · die · das Blitz** – 60-second article game, **Mixed review** and **Fix my mistakes**
- Daily XP goal, streak, levels, 15 achievements, word of the day and celebrations; progress stays on your device
- Premium black theme with colour-coded articles and topics
- Installable (Add to Home Screen) and works offline

## Tech
React + TypeScript + Vite, Tailwind CSS v4, shadcn/ui components (Radix), Motion, vite-plugin-pwa. Deployed with GitHub Actions to GitHub Pages.

```bash
npm install
npm run dev
```

Word list source: Goethe-Institut, *Goethe-Zertifikat A1: Start Deutsch 1 – Wortliste*. Topic grouping, English meanings and IPA hints were added for study and may contain small mistakes.
