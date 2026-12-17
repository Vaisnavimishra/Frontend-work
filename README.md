# All work: "What do I do first?"

Live: https://vaisnavimishra.github.io/Frontend-work/

## The 3 questions (10 am)
1. What is late right now, and how late?
2. What is blocked, and who owns it?
3. What is due in the next 7 days, and is anything waiting on the client?

## What I changed

**Moved**
- Overdue work now sits at the top. Its due date is shown as "N days late" in red instead of a plain date, so it can be spotted without reading.
- The due date moved to the first column, because it is the thing people scan for.

**Grouped**
- Jobs are grouped as Overdue, Blocked, Due in 7 days, Later and Done. Each job lives in exactly one group, and late wins over blocked, so nothing is counted twice.
- A four-card strip at the top answers the three questions with numbers: Overdue, Blocked, Due in 7 days and In client review. Each card is also a filter. Click it to see only those jobs, click again to clear.
- Long groups show 20 rows, then "Show more". This keeps the 5x data state fast and readable.

**Hidden behind a click**
- Done work is collapsed by default. It is still one click away.
- Any group can be collapsed.

**Removed (as columns)**
- ID, Brand and Type are no longer columns. They sit as small grey text under the title: same information, less visual weight.
- Priority: only High and Urgent get a coloured badge. Normal and Low stay as quiet text.

Nothing was dropped. Every field from the data is still on every row.

## Things to know
- The Blocked card counts every job with status "blocked". The Blocked group only shows blocked jobs that are not yet late. A blocked job that is also late appears under Overdue with a "Blocked" chip, so it never shows up twice. This is why the card number can be higher than the group count.
- "Today" comes from the `today` field in the data, not from the system clock, so overdue is always calculated against the dataset's date.
- I did not add any fields to the data.

## States and themes
- Normal, Empty and 5x data can be switched from the header. The 5x copies get shifted due dates so the groups stay varied.
- Filters (client, owner, type, status and search) work on the real JSON. The sidebar client list also filters.
- Light and dark themes. The theme follows the system setting at first and can be switched with the button.
- On a phone, each row stacks and the summary cards become a 2x2 grid.

## How to run
```
python3 -m http.server 8000
```
Then open http://localhost:8000. Opening index.html directly will not load the data.

## How I used AI
I used Claude to plan the design (the 3 questions and the grouping idea) and to write the first version of the HTML, CSS and JavaScript. After that I ran it on the real data, checked the counts against `data/work-items.json`, and tested the empty, 5x, dark and phone states. [Write here what you fixed or changed by hand, for example the owner avatar overlap, and what you checked yourself.] I deployed it on GitHub Pages and committed through vscode.dev.