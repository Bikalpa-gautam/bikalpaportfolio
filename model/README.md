# Pico

Pico is an English-language topic classifier for Bikalpa Gautam’s portfolio. The code, examples and weights in this directory are available under the MIT licence. It runs offline after the files have loaded. The chat sends no visitor text to a server and keeps conversation context in memory for the page session.

## Reproduce the weights

From the repository root, run `node model/train.mjs` with Node 22.12 or newer. No other packages or downloads are required. Run `node checks.mjs` from the same directory for regression checks.

- `questions.js` contains 676 hand-authored example phrases across 44 topics, including questions about projects and everyday conversation. These are synthetic examples. No visitor logs were used.
- `net.js` normalises text and hashes words, word pairs and character trigrams into 3,072 sparse signed features. It also contains the inference code.
- `train.mjs` trains a single hidden layer of 48 tanh units using a softmax cross-entropy objective, seeded shuffling and stochastic gradient descent. It quantises each of the two weight matrices independently.
- `pico.bin` is 149,576 bytes. The first eight bytes are two little-endian float32 scales. Next come row-major signed int8 input weights followed by output weights. Topic order follows the keys of `examples`.

## How answers work

The site combines neural inference with a word and trigram similarity search. Direct commands, specific personal questions, simple calculations and conversational follow-ups use explicit handlers. The exact example phrases take a short path. [The guide](../pico.js) chooses a response from [the portfolio notes](../replies.js). If the weights fail to load, phrase matching and retrieval still work.

To add topics, edit the examples and the corresponding replies, retrain and update regression checks. Keep the output order aligned. Change the cache version when deploying new weights or JavaScript.

This is a small closed-domain classifier. It cannot compose free-form answers, look up new facts or reliably interpret complex questions and negation. Confidence is a routing heuristic. The regression tests include examples used during development and do not measure performance on unseen visitor questions.
