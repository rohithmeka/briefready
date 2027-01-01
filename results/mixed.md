# Test messages: mixed (10)

Run on 2027-01-01T06:33:34.574Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 10 | 0 |
| Firm points Confirmed, on the right side | 18 of 18 (100%) | at least 85% |
| Stated points found, any label | 28 of 28 (100%) | at least 90% |
| Open decisions found | 104 of 104 (100%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- none

## AI and word check together (10 answered)

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 1 of 10 | 0 |
| Firm points Confirmed, on the right side | 16 of 18 (89%) | at least 85% |
| Stated points found, any label | 28 of 28 (100%) | at least 90% |
| Open decisions found | 104 of 104 (100%) | at least 90% |
| Most questions already answered by one message | 1 | at most 1 |

Failures:
- #3 confirmed but open: pages
- #7 not confirmed: website
- #10 not confirmed: Home, Admissions, Contact
- #10 asks again: page_list

## Same AI, only told "do not assume"

- Confirmed lines that are not the client's exact words: 24 (some may be fair rewording; read them before drawing conclusions)
- Open phrases inside a confirmed line: 2 of 10
