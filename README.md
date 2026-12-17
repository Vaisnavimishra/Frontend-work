# All work: "What do I do first?"

## The 3 questions (10 am)
1. What is late right now, and how late?
2. What is blocked, and who is it stuck with?
3. What is due in the next 7 days, and is anything waiting on a client?

## What I changed
**Moved**
- Overdue work now sits at the top, with "N days late" in red instead of a raw date.
- Due date moved to the first column. It is the thing people scan for.

**Grouped**
- Jobs are grouped as Overdue, Blocked, Due in 7 days, Later, Done. Each job lives in exactly one group (late wins over blocked), so nothing is counted twice.
- A four-number strip at the top answers the questions directly. Each number is also a filter.
- Long groups show 20 rows with "Show more", so 5x data stays fast and readable.

**Hidden behind a click**
- Done work is collapsed by default. It is still one click away.
- Long groups can be collapsed.

**Removed (as columns)**
- The ID, Brand and Type columns became small grey text under the title. Same information, less weight.
- Priority: only High and Urgent get a coloured badge. Normal and Low stay as quiet text.

Nothing was dropped. Every field is still on every row.

## Extras
- Client, owner, type and status filters plus search, all working on the JSON data.
- State switch in the header: Normal, Empty, 5x data (the 5x copies get shifted due dates).
- Light and dark theme. Phone layout stacks each row.
- "Today" comes from `today` in the data, not the system clock.

## How I used AI
(Write this yourself: what you asked the AI to do, and what you changed or checked by hand.)