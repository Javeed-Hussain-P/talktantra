<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/d4bb43de-61eb-4a5f-9d72-d279aa8ff016

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env` and set `GROQ_API_KEY` (server-side only)
3. Run the app:
   `npm run dev`

AI provider: Groq (free tier) + browser-native Web Speech API.
- **Text & reasoning:** `openai/gpt-oss-20b` (or `GROQ_CHAT_MODEL` from `.env`)
- **Live Voice:** Browser `SpeechRecognition` -> Groq Chat Completions (streamed) -> Browser `SpeechSynthesis`
- **Record & Ask:** Browser `MediaRecorder` -> Groq `whisper-large-v3-turbo` -> editable transcript -> Groq Chat Completions -> Browser `SpeechSynthesis`
- **Document Analysis:** Local PDF.js text extraction + local Tesseract.js OCR -> Groq text analysis
- **Health check:** `GET /api/health?checkModels=true` (add `&checkChat=true` to run one minimal live chat check)
