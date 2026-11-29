# Persistent uploads

HealthNexus stores the parsed rows for each CSV in a Postgres table named `healthnexus_dataset_files`. The table is created automatically the first time the app connects. Uploading a file replaces the saved version of that same file. The original CSV file is not retained; the parsed records, filename, validation warnings, row count and upload time are stored.

## Local setup

1. Create a free Postgres database, for example through Neon or its Vercel Marketplace integration.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_URL` to the database's Postgres connection string.
4. Start the app with `bun run dev` and open **Data & Methodology** to upload files.

## AI insights

Create a Cloudflare API token with **Account → Workers AI → Read** permission and add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` to `.env.local`. Do not use R2 S3 credentials for AI. The default model is `@cf/zai-org/glm-4.7-flash`. The app sends calculated aggregate metrics and the question; it does not send CSV rows. Add the same variables to Vercel to enable AI there. Workers AI currently includes 10,000 neurons per day on the free plan, and this app also limits each IP to 20 requests per day.

Standard Workers AI requests are not retained or used to train models under Cloudflare's current data-use policy. Do not send patient-identifiable records to the AI service.

Do not commit `.env.local`. The sign-in page uses shared credentials stored in the client and does not authenticate individual users. Google, Microsoft, and Apple sign-in are not connected.

## Vercel setup

Connect the Postgres database to the Vercel project. The Neon integration supplies `DATABASE_URL`; if configuring it manually, add that variable in the Vercel project environment settings. Redeploy after changing environment variables.

Each file has a 4 MB upload limit. Analytics remain empty until all five CSV files are saved and their IDs and joins validate. The **Sample** download beside each upload button is a header-only CSV template; open it in Excel, add the rows, and save it as CSV before uploading.

The dataset API has no server-side authorization. Anyone with the deployment URL can access, upload, replace, or clear records directly. Use only aggregate data; do not upload patient-identifiable or other sensitive records.
