# TalkTantra 🇮🇳
### Your Voice. Your Rights. Your Power.

**TalkTantra** is a voice-first AI citizen assistance platform designed to help people understand government services, legal information, documents and financial decisions through simple, conversational interaction.

Instead of navigating complicated information and procedures alone, citizens can ask questions in everyday language and receive guided assistance.

## 🎯 Problem We Address

Many citizens face difficulties understanding government procedures, legal processes, official documents and financial information. Information can be difficult to find, technical language can be confusing, and knowing the next step is not always easy.

TalkTantra aims to make citizen assistance more accessible through an AI-powered conversational interface.

## 💡 Our Solution

TalkTantra combines voice interaction, AI-powered responses and document processing in one platform.

Users can speak or type their questions, analyse documents, explore assistance options and prepare action drafts for review.

## ✨ Key Features

### 1. Voice-First AI Assistance
- Live voice interaction.
- Audio recording and transcription.
- Text-based conversations.
- Spoken AI responses using browser speech synthesis.
- Shared conversation experience across interaction modes.

### 2. Legal Assistance
- Ask questions about legal procedures.
- Understand legal concepts in simpler language.
- Receive guidance on possible next steps.
- Access relevant official information and resources.

### 3. Document Analysis
- Upload supported documents and images.
- Extract text from selectable-text PDFs.
- OCR-based text extraction from images.
- Understand and summarise document information.

### 4. Financial Assistant
- Loan affordability assessment.
- EMI and repayment calculations.
- Understand financial risks and affordability.
- Receive explanations in accessible language.

### 5. My Actions
- Prepare guided application and communication drafts.
- Review generated content before taking action.
- Keep the citizen in control of the final decision.

## 🏗️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Backend | Node.js, Express |
| AI Responses | Groq API |
| Speech Transcription | Groq Whisper |
| Text-to-Speech | Browser SpeechSynthesis |
| PDF Processing | PDF.js |
| Image OCR | Tesseract.js |
| Containerisation | Docker, Docker Compose |

## 🚀 Run TalkTantra Using Docker

### Prerequisites
- Docker Desktop
- Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/Javeed-Hussain-P/talktantra.git
cd talktantra
```

### 2. Configure environment variables

Copy the sample environment file:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

Add your actual Groq API credentials to the local `.env` file. Never publish this file.

### 3. Start the application

```bash
docker compose up --build
```

### 4. Open TalkTantra

Visit:

```text
http://localhost:3000
```

The Docker configuration also allows the application homepage to start without a `.env` file. AI-powered API features require valid provider credentials.

### 5. Stop the application

```bash
docker compose down
```

## 💻 Run Without Docker

### Requirements
- Node.js 22 or compatible version
- npm

### Installation

```bash
npm ci
```

Configure your local `.env` file using `.env.example`, then start the application:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## 🔐 Security

- API credentials must remain in local environment files.
- `.env` files are excluded from Git.
- `.env.example` contains sample configuration placeholders.
- Users should review generated application drafts before taking action.

## ⚠️ Important Note

TalkTantra is an AI-powered citizen assistance prototype. Its responses are intended to provide general information and guidance, not replace qualified legal, financial or government-authority advice but due to unavailability of API keys the few features might not work. Users should verify important information with official sources.

## 📌 Project Status

TalkTantra is under active development. The current prototype includes voice interaction, AI-assisted conversations, legal assistance, document analysis, financial assistance and guided action drafting.

## 👨‍💻 Repository

**GitHub:** https://github.com/Javeed-Hussain-P/talktantra

**Project:** TalkTantra — Your Voice. Your Rights. Your Power.
