---
title: How we built Intelligent UI in ChatGPT
url: https://openai.com/index/how-we-built-intelligent-ui
archiveUrl: https://web.archive.org/web/20261222203741/https://openai.com/index/how-we-built-intelligent-ui/
company: OpenAI
publishedAt: 2026-12-18
addedAt: 2026-12-19
kind: architecture
domains: [ai, frontend, mobile]
tags: [generative-ui, jsx, streaming, sandboxing, native-rendering, compilers]
difficulty: intermediate
pinned: true
tldr: ChatGPT answers can now be small interfaces the model writes as Markdown, JSX and JavaScript, compiled on the server while it streams and drawn as native views on each platform.
---

For its first years ChatGPT answered in Markdown, which is cheap in tokens, easy to show while it streams and well known to the models, but limited to formatted text. OpenAI tried two ways past that. Letting the model write HTML gave it plenty of freedom, but describing layout, styling and behaviour takes many tokens, so answers were slow, and on mobile each one needed a WebView, which felt like an embedded web page and sometimes crashed the app when several were open. Cards designed in advance, such as a weather card, were fast and polished but broke down as soon as a request strayed from their shape, like comparing two cities side by side, and no team could build a card for every kind of question.

Intelligent UI aims for the range of HTML with the speed and finish of those cards. The model writes an MDX-like mix of Markdown, JSX and JavaScript, using a small library of low-level components (boxes, text and so on) instead of HTML elements, and React-style state and callbacks for interaction. Sticking to syntax the models already learned in pretraining meant training could focus on judgement rather than a new language. Each component is designed to look right with no settings at all, because an answer is seen while it is written and the model gets one pass with no chance to check and fix the result; good defaults also save tokens. The format is built to stream: unfinished tags are closed automatically, and the model writes the code for a control just before the control, so people can use one part of an answer while the rest arrives. For needs beyond the components, such as 3D or audio, the model can still fall back to inline HTML with ChatGPT's styles passed in.

Three new parts sit in the response path. A server-side compiler turns the streaming answer into a JavaScript program, closing tags early so components appear sooner and starting slow work, such as image searches, as soon as the model asks for it. A runtime on each client runs that program in an isolated sandbox, so model-written code can't touch the rest of the page, and keeps each component's identity and state across updates, so a slider the user has moved doesn't jump back as more of the answer streams in. Renderers then draw the result as native views on mobile, where most conversations start. Turning the stack on first more than doubled server CPU in load tests; OpenAI says agents profiling it in parallel helped cut the extra cost to a low single-digit percentage before launch. It also says it attacked the sandbox with automated red-teaming, including attempts to leak data to a decoy endpoint. The post is a product launch and promotes OpenAI's own models and tools along the way.

## Key lessons

- Build new formats on syntax a model already knows well, and spend training on judgement rather than on teaching new grammar.
- When output is shown while it's generated, put style and layout into strong defaults so fewer decisions have to be right first time.
- Design for partial output: close structures automatically and put the code for each control next to it, so people can act before generation ends.
- Run model-written code in a sandbox with a narrow API, and test that boundary with adversarial attempts to send data out.
