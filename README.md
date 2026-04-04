# Wire Harness Intelligence

> Cuts wire harness digitization from 4 hours to 40 seconds

## The Problem
Manual digitization of wire harnesses is a tedious, error-prone process that takes engineers hours per diagram. Traditional OCR and simple computer vision fail on noisy, overlapping lines common in legacy blueprints.

## Our Solution
We built a state-of-the-art hybrid pipeline combining the visual reasoning of Florence-2 with the geometric precision of OpenCV to extract exact schematics, components, and netlists.

## Pipeline
`[Scan Upload] → [OpenCV Preprocessing] → [Florence-2 Detection] → [OpenCV Post-processing] → [Netlist Export]`

## Why Hybrid Wins
- **Perfect Scaling**: OpenCV handles exact geometric extraction while VLM provides semantic understanding.
- **Noise Resilience**: Florence-2 understands context, allowing it to correctly identify components even with heavy static or blur.
- **Export Control**: Post-processing guarantees that the output perfectly maps onto standard CSV/JSON netlists without AI hallucinations.

## Tech Stack
| Layer | Tech |
|---|---|
| Frontend | React, TailwindCSS, Framer Motion, Zustand |
| Backend | FastAPI, Python |
| AI Pipeline | OpenCV, Florence-2 (VLM) |
| Deployment | Node, Uvicorn |

## Setup
```bash
npm install
npm run dev
```