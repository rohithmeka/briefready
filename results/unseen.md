# Test messages: unseen (10)

Run on 2027-01-01T06:42:18.593Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 11 | 0 |
| Firm points Confirmed, on the right side | 24 of 24 (100%) | at least 85% |
| Stated points found, any label | 35 of 35 (100%) | at least 90% |
| Open decisions found | 100 of 100 (100%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- none

## AI and word check together (8 answered)

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 8 | 0 |
| Firm points Confirmed, on the right side | 21 of 22 (95%) | at least 85% |
| Stated points found, any label | 30 of 30 (100%) | at least 90% |
| Open decisions found | 78 of 78 (100%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- #24 not confirmed: company website

## Same AI, only told "do not assume"

- Confirmed lines that are not the client's exact words: 28 (some may be fair rewording; read them before drawing conclusions)
- Open phrases inside a confirmed line: 2 of 7

No answer from the AI:
- #26 gemini-3.5-flash-lite: 400 INVALID_ARGUMENT; gemini-3.5-flash-lite: 429 RESOURCE_EXHAUSTED; gemini-3.8-flash: 400 INVALID_ARGUMENT; gemini-3.8-flash: too slow; gemini-3.6-flash: 400 INVALID_ARGUMENT; gemini-3.6-flash: 503 UNAVAILABLE
- #27 gemini-3.5-flash-lite: 400 INVALID_ARGUMENT; gemini-3.5-flash-lite: 429 RESOURCE_EXHAUSTED; gemini-3.8-flash: 400 INVALID_ARGUMENT; gemini-3.8-flash: 503 UNAVAILABLE; gemini-3.6-flash: 400 INVALID_ARGUMENT; gemini-3.6-flash: 503 UNAVAILABLE
- #28 gemini-3.5-flash-lite: 400 INVALID_ARGUMENT; gemini-3.5-flash-lite: 429 RESOURCE_EXHAUSTED; gemini-3.8-flash: 400 INVALID_ARGUMENT; gemini-3.8-flash: 503 UNAVAILABLE; gemini-3.6-flash: 400 INVALID_ARGUMENT; gemini-3.6-flash: 503 UNAVAILABLE
