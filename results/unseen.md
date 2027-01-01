# Test messages: unseen (10)

Run on 2027-01-01T07:56:23.731Z. Labels were written before any run.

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

## AI and word check together (10 answered)

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 11 | 0 |
| Firm points Confirmed, on the right side | 23 of 24 (96%) | at least 85% |
| Stated points found, any label | 35 of 35 (100%) | at least 90% |
| Open decisions found | 100 of 100 (100%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- #24 not confirmed: company website

## Same AI, only told "do not assume"

- Confirmed lines that are not the client's exact words: 34 (some may be fair rewording; read them before drawing conclusions)
- Open phrases inside a confirmed line: 4 of 11
