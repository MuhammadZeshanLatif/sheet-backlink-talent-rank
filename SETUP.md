# Shared Status Database — 5 minute setup

The tracker works out of the box, but each person's statuses stay in their own
browser until you connect a Google Sheet. Do this once and everyone sees the
same Initial / Pending / Live record.

## 1. Create the sheet

1. Go to <https://sheets.new> and name it e.g. `TalentRank Comment Status`.
2. **Extensions ▸ Apps Script**.
3. Delete the sample `myFunction` code, paste everything from
   [google-apps-script.gs](google-apps-script.gs), and save.

## 2. Deploy it as a web app

1. **Deploy ▸ New deployment ▸** gear icon **▸ Web app**.
2. Set:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
3. **Deploy**, approve the permission prompt, and copy the **Web app URL**
   (it ends with `/exec`).

> `Anyone` means anyone holding that URL can read and write the sheet. Keep the
> URL inside the team. Nobody needs a Google login to use the tracker.

## 3. Wire it into the page

Open [index.html](index.html), find this line near the top of the `<script>`:

```js
const SHEET_API_URL = '';
```

Paste your URL between the quotes:

```js
const SHEET_API_URL = 'https://script.google.com/macros/s/AKfy.../exec';
```

Commit and push. Every teammate who opens the page is now on the shared sheet.

**Testing without editing the file?** Click **Connect Sheet** in the toolbar and
paste the URL — it is stored in your browser only, which is handy for a trial
run before committing it for everyone.

## How it behaves

- Changing a dropdown saves locally first, then pushes to the sheet, and stamps
  the row with the name typed in the **Your name** box and the current time.
- The page re-reads the sheet every 15 seconds (and whenever you switch back to
  the tab), so other people's updates appear on their own.
- Offline or sheet unreachable? The pill shows `n change(s) waiting` and the
  queue is retried automatically — nothing is lost.
- **Database Sheet** opens an in-page view of every record with filters, search,
  and CSV export.
- A local status set *before* connecting is pushed up on the first sync, so
  nothing you already marked gets lost.

## Sheet columns

| RowID | No | Website | Keyword | Status | UpdatedBy | UpdatedAt |
|-------|----|---------|---------|--------|-----------|-----------|

`RowID` is the website URL and is the unique key — the script updates that row
in place instead of appending duplicates. Edits made directly in the Google
Sheet flow back to the page on the next poll.

## Redeploying after a script change

Apps Script keeps the old code live until you redeploy: **Deploy ▸ Manage
deployments ▸** pencil icon **▸ Version: New version ▸ Deploy**. The URL stays
the same.
