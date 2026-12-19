---
title: "Voxtral Transcribe 3: Under the hood."
url: https://mistral.ai/news/voxtral-transcribe-3-tech-deep-dive/
archiveUrl: https://web.archive.org/web/20261214052423/https://mistral.ai/news/voxtral-transcribe-3-tech-deep-dive/
company: Mistral AI
publishedAt: 2026-12-01
addedAt: 2026-12-19
kind: architecture
domains: [ai, ml]
tags: [speech-recognition, transcription, diarization, voice-activity-detection, context-biasing]
difficulty: deep-dive
tldr: Mistral details Voxtral Transcribe 3, covering its architecture, training across four phases, diarization metrics, flexible context biasing, and semantic voice activity detection for realtime agent turns.
---

Mistral AI outlines the system architecture and training regimen for Voxtral Transcribe 3 and its streaming counterpart, Voxtral Transcribe Realtime 3. Both models attach audio encoders to text language models through an MLP adapter operating at 12.5 Hz, initialising the language decoders from Ministral 3B for the Mini variant and Mistral Small 4 for the Small variant. The training workflow follows four discrete stages: widespread pre-training, context window extension via YaRN, learning rate cooldown with high-quality data, and offline direct preference optimisation (DPO). The model sequence relies on special prefix tokens to toggle features such as speaker diarization, language forcing, and context biasing across 53 languages.

The engineering team also evaluates diarization and end-of-turn detection. They note that standard timing-based Diarization Error Rate (DER) penalises models when ground truth sets contain unlabelled silence, showing that a simple rule merging close segments artificially boosts DER scores without improving predictions. Instead, they favour text-grounded Concatenated Minimum Permutation Word Error Rate (cpWER). For voice agents, the realtime model pairs acoustic tracking with a semantic voice activity detection head in the decoder, combining text understanding with audio signals in an adjustable state machine to prevent premature cut-offs during conversational pauses.

Finally, the post examines context biasing using keyphrase term lists, historical dialogue turns, or free-form paragraphs to correct specialised terms like company names and medications without fine-tuning. The write-up concludes by pointing developers towards Mistral's API configurations and Voice Agents SDK.

## Key lessons

- Timing-based diarization metrics like DER can be distorted by loose ground truth annotations that include silences, making word-grounded metrics such as cpWER more dependable.
- Initialising multimodal decoders from established large language model backbones transfers domain entity knowledge directly into transcription accuracy.
- Natural end-of-turn detection in voice interfaces requires analysing the semantic meaning of speech rather than relying purely on acoustic silence.
- Supporting arbitrary text paragraphs for context biasing avoids the operational complexity of extracting explicit keyword lists before inference.
