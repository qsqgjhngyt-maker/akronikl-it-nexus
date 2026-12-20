# Workshop · Contract at the boundary

An employee files a request through the web client. A coordinator opens the same record through a second client. Sometimes the response is lost after the save, and the notification provider recovers later. Keep [R1–R4](workshop-case.en.md) and the decisions in [ADR-001](artifacts/portfolio-example.en.md) and [ADR-002](artifacts/structure-lab-example.en.md).

| Participant | What it knows before the exchange | What the agreement provides |
| --- | --- | --- |
| Employee client | Operation key `K-7`, equipment `A-17`, and description “noise” | A saved request number, a key conflict, or an error |
| Coordinator client | Number `R-101` | The request record when the read is authorized |
| Background dispatcher | A dispatch job and the request number | An acknowledgement or a pending state for another attempt |
| Provider | Only the number from the request fields | A request to use its delivery channel |

The HTTP representation is a teaching agreement for the two clients. The model gets a role from explicit context. The form carries only the request fields. The request and dispatch job are still recorded together. [Module 4](workshop-state-case.en.md) covers the repair lifecycle separately. Dispatch state belongs to the dispatch job.

You can work through the scenarios on paper. The local Node.js model replays the same exchanges in memory with fictional data. It uses no network calls, identity service or database.
