# Platform rules behind the patterns

Where a tool's own description says more, the description wins. These are the rules the patterns are built to, so a
page or Request that leaves a pattern keeps working.

## Requests

- One SQL statement. Parameters are `{{name}}` with a declared type (`string`, `integer`, `decimal`, `uuid`, `date`,
  `timestamptz`, `boolean`, `string[]`, `json` with a `schema`, and others the tool lists). Cast a parameter where its
  type is not obvious from its place, for example `{{due_on}}::date` in a select list.
- A write (`INSERT`, `UPDATE`, `DELETE`) needs `max_affected_rows`, must not start with `WITH`, and must not hide a
  write inside a CTE. Put a CTE you need into a derived table in `FROM`. `RETURNING` and `ON CONFLICT` are fine.
- Every `UPDATE` and `DELETE` has a `WHERE` that names one instance (`board_key = '...'`) and one row.
- Many rows in one call: a `json` parameter read with `jsonb_to_recordset({{rows}}::jsonb) AS r(...)`, joined to
  the instance's own rows so nothing outside it can be touched, and a cap that matches the parameter's `maxItems`.
- In reads, Ekaya follows joins, plain `WITH`, `GROUP BY`, window functions and derived tables with aliases. Write a
  subquery in a select list or a predicate as a join, and avoid `WITH RECURSIVE` and set operations inside a CTE.

## Tables

- Pass each statement as its own entry to `propose_project_database_migration`.
- `CREATE TABLE`, `CREATE INDEX`, `CREATE VIEW`, `CREATE FUNCTION ... LANGUAGE plpgsql`, `CREATE TRIGGER`, generated
  columns and `gen_random_uuid()` are accepted. Use a `CHECK` constraint instead of an enum type. No materialized
  views and no `INSERT` or `UPDATE` inside a migration.
- A trigger is how one Request changes a row and records its history at once.
- Rows only one viewer may see need an `owner_sub` column; the migration tool's description says how to bind it.

## Reads in the page

- An answer is complete only when it says `stream_status: "complete"`. The kit refuses anything else rather than
  show a partial list as if it were whole.
- Aggregate in SQL. A read returns at most 100,000 rows and the page should never need more than a few thousand.

## The page

- Served on its own host under a policy that allows the app's own files plus inline scripts and styles. Scripts,
  fonts, styles and images from other hosts, `eval`, workers, `data:` images and embedding in a frame are blocked.
- An app holds at most 500 files of at most 5 MiB each. Allowed types are listed in `publish_app_version`.
- The page calls only Requests its published version records. Pass every id in `requests` and publish with
  `strict_recording: true` so the list is exact.
- A Request with a confirmation policy answers `confirmation_required` and waits for a person on Ekaya's approval
  page; the kit shows that as a banner with a link to it.
