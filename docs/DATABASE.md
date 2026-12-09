# Database requirements

PaperAgent reads and writes public.papers through the DATABASE_URL connection string. The main papers table is not created automatically; the existing n8n analysis workflow is expected to populate it.

The web app expects these fields:

- id
- title, authors, author_count
- journal, volume_issue, pages, pub_date
- doi, issn, author_role
- role_evidence_quote, role_evidence_page, role_evidence_position
- review_note, applicant_name, source_file, needs_review
- author_keywords, topic_keywords, topic_keywords_ko, main_topic
- manual_fields, manual_updated_at

manual_fields stores a JSON object containing fields manually changed in the review screen. manual_updated_at stores the last manual-edit timestamp.

If the two manual-review columns are missing, back up the database, inspect db/001_manual_review_columns.sql, and apply it to the target database.

The Next.js application and n8n workflow must connect to the same PostgreSQL database. Otherwise, records inserted by n8n will not appear in the website.
