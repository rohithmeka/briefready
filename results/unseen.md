# Test messages: unseen (10)

Run on 2026-12-31T04:43:59.308Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 11 | 0 |
| Firm points Confirmed, on the right side | 23 of 24 (96%) | at least 85% |
| Stated points found, any label | 30 of 35 (86%) | at least 90% |
| Open decisions found | 100 of 100 (100%) | at least 90% |
| Most questions already answered by one message | 1 | at most 1 |

Failures:
- #22 asks again: content
- #23 not confirmed: pay by UPI
- #23 not found: pay by UPI
- #23 asks again: features
- #24 not found: flexible on time
- #25 not found: Like Amazon but small
- #25 not found: How much will it cost
- #27 not found: calendar

## AI and word check together

Not run: no GEMINI_API_KEY was set.
