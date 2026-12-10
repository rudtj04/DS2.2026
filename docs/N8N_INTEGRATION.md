# n8n integration contract

The Next.js upload API sends the selected ZIP to the configured n8n Production Webhook.

## Expected Webhook

- Method: POST
- Path: `paperagent-upload`
- Binary input property: `paper`
- Response: respond immediately / on received
- Use the Production URL and activate the workflow.
- Configure Header Auth with header name `x-paperagent-secret`.
- The credential value must exactly match `N8N_WEBHOOK_SECRET` configured in the Next.js server environment.

The upload API sends multipart/form-data with the binary field name `paper`. ZIP extraction and subsequent PDF processing nodes must read that same binary property.

Configure OpenAI and PostgreSQL credentials inside the target n8n instance. Credential IDs from another n8n instance cannot be assumed to work after importing a workflow.

## Database

The n8n PostgreSQL credential and the Next.js `DATABASE_URL` must point to the same Supabase PostgreSQL database and schema.

## Progress display in this web version

This source does not send `job_id` or `run_id` and does not use a progress callback endpoint. The upload screen polls `/api/stats` every eight seconds and compares the total row count with the count captured before upload. It marks the operation complete after the total count has increased and then remains unchanged for repeated polls.

Therefore:
1. n8n and Next.js must use the same database.
2. Do not configure a callback payload that this source does not send.
3. Concurrent uploads or upserts that do not increase the total row count can make the completion indicator inaccurate.
