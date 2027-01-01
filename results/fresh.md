# Test messages: fresh (10)

Run on 2027-01-01T07:56:03.096Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 15 | 0 |
| Firm points Confirmed, on the right side | 26 of 26 (100%) | at least 85% |
| Stated points found, any label | 41 of 41 (100%) | at least 90% |
| Open decisions found | 100 of 101 (99%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- #9 does not ask: features

## AI and word check together (10 answered)

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 15 | 0 |
| Firm points Confirmed, on the right side | 25 of 26 (96%) | at least 85% |
| Stated points found, any label | 41 of 41 (100%) | at least 90% |
| Open decisions found | 100 of 101 (99%) | at least 90% |
| Most questions already answered by one message | 1 | at most 1 |

Failures:
- #2 asks again: page_list
- #4 not confirmed: website
- #9 does not ask: features

## Same AI, only told "do not assume"

- Confirmed lines that are not the client's exact words: 38 (some may be fair rewording; read them before drawing conclusions)
- Open phrases inside a confirmed line: 7 of 15
