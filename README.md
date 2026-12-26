# MedPulse

## Before this goes live
Deploy the server and the website together: the new website needs the new server.

1. Database: create a free project at neon.com and copy its connection string.
2. Server host (Render): add the settings `DATABASE_URL` (the connection string) and `APP_PASSWORD` (a long password you choose).
3. Website host (Vercel): optional `VITE_API_URL` if the server address changes.

Never put these values in the code or in a chat.

## What it does
- Collects the feeds listed in `server/feeds.js`; Settings shows which ones fail.
- Keeps untagged unread articles 15 days, "Worth reading" 30 days; "Critical read", saved and read articles stay.
  Expired or deleted articles stay recoverable in Archive for 30 days.
- Clean-up runs when the server refreshes (when someone visits after 30 minutes).
- Categories come from the journal plus words in the title and abstract; you can correct them under •••.
- Tags are set by hand. AI rating is not built (`server/classification-rules.md`).

## Not covered yet
Annals of Internal Medicine, European Heart Journal, JACC: Heart Failure, Annals of Oncology, Cancer Discovery,
Blood, Blood Cancer Discovery, Clinical Cancer Research, JCO Clinical Cancer Informatics, conference abstracts.
