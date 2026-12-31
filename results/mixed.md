# Test messages: mixed (10)

Run on 2026-12-31T11:18:28.485Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 10 | 0 |
| Firm points Confirmed, on the right side | 17 of 18 (94%) | at least 85% |
| Stated points found, any label | 28 of 28 (100%) | at least 90% |
| Open decisions found | 104 of 104 (100%) | at least 90% |
| Most questions already answered by one message | 1 | at most 1 |

Failures:
- #10 not confirmed: Home, Admissions, Contact
- #10 asks again: page_list

## AI and word check together

Not run: no GEMINI_API_KEY was set.
