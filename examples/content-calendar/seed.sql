-- Sample data for the content calendar example: a made-up solo studio owner's plan across five channels.
-- Every title, person and address here is invented.
-- Days are counted from the Monday of the current week (week 0, dow 0), from five weeks back to five weeks ahead,
-- so the calendar always shows published work behind today, drafts around it and ideas ahead. An item takes its
-- "past" status once its day has gone by and its "ahead" status until then. Four items in earlier weeks are
-- left open on purpose: they are the overdue ones.

INSERT INTO calendar_categories (calendar_key, category_key, name, position) VALUES
  ('[[calendar_key]]', 'newsletter', 'Newsletter', 1),
  ('[[calendar_key]]', 'linkedin', 'LinkedIn', 2),
  ('[[calendar_key]]', 'blog', 'Blog', 3),
  ('[[calendar_key]]', 'video', 'Video', 4),
  ('[[calendar_key]]', 'podcast', 'Podcast', 5);

INSERT INTO calendar_statuses (calendar_key, status_key, name, position, kind) VALUES
  ('[[calendar_key]]', 'idea', 'Idea', 1, 'open'),
  ('[[calendar_key]]', 'drafted', 'Drafted', 2, 'open'),
  ('[[calendar_key]]', 'scheduled', 'Scheduled', 3, 'open'),
  ('[[calendar_key]]', 'published', 'Published', 4, 'done'),
  ('[[calendar_key]]', 'dropped', 'Dropped', 5, 'dropped');

CREATE TEMP TABLE seed (n serial, week int, dow int, category text, title text, past text, ahead text, notes text, url text);

INSERT INTO seed (week, dow, category, title, past, ahead, notes, url) VALUES
  (-5, 0, 'linkedin', 'Why I stopped billing by the hour', 'published', 'published', NULL, NULL),
  (-5, 1, 'newsletter', 'Issue 38: What a slow month taught me', 'published', 'published', NULL, 'https://smallstudio.example/letters/38'),
  (-5, 3, 'blog', 'The one-page proposal, annotated', 'published', 'published', 'Most read post of the quarter. Worth a follow-up.', 'https://smallstudio.example/blog/one-page-proposal'),
  (-5, 4, 'podcast', 'Ep 21: Pricing a rebrand with Ines Duarte', 'published', 'published', NULL, 'https://smallstudio.example/podcast/21'),
  (-4, 0, 'linkedin', 'Carousel: five signs a client is a good fit', 'published', 'published', NULL, NULL),
  (-4, 1, 'newsletter', 'Issue 39: The retainer conversation', 'published', 'published', NULL, 'https://smallstudio.example/letters/39'),
  (-4, 2, 'video', 'Studio tour: the desk setup', 'published', 'published', NULL, 'https://smallstudio.example/video/desk-setup'),
  (-3, 1, 'newsletter', 'Issue 40: Raising rates without losing sleep', 'published', 'published', NULL, 'https://smallstudio.example/letters/40'),
  (-3, 2, 'linkedin', 'Poll: fixed fee or day rate?', 'dropped', 'dropped', 'Dropped: ran the same poll three months ago.', NULL),
  (-3, 3, 'blog', 'How I scope a brand sprint', 'published', 'published', NULL, 'https://smallstudio.example/blog/scoping-a-brand-sprint'),
  (-3, 4, 'podcast', 'Ep 22: From freelancer to studio with Tomasz Wrona', 'published', 'published', NULL, 'https://smallstudio.example/podcast/22'),
  (-3, 4, 'linkedin', 'What a discovery call should cover', 'drafted', 'drafted', 'Outline is done. Needs the two questions I always forget to ask.', NULL),
  (-2, 0, 'linkedin', 'Three emails I send before kickoff', 'published', 'published', NULL, NULL),
  (-2, 1, 'newsletter', 'Issue 41: A calmer way to send invoices', 'published', 'published', NULL, 'https://smallstudio.example/letters/41'),
  (-2, 2, 'video', 'Walkthrough: my client portal', 'published', 'published', NULL, 'https://smallstudio.example/video/client-portal'),
  (-2, 4, 'blog', 'A year of retainers, in numbers', 'idea', 'idea', 'Pull the numbers from the invoicing export first.', NULL),
  (-1, 0, 'linkedin', 'Before and after: a pricing page rewrite', 'published', 'published', NULL, NULL),
  (-1, 1, 'newsletter', 'Issue 42: Saying no to a good project', 'published', 'published', NULL, 'https://smallstudio.example/letters/42'),
  (-1, 2, 'linkedin', 'Carousel: the kickoff checklist', 'scheduled', 'scheduled', 'Slides are in the shared folder. Was meant to go out with issue 42.', NULL),
  (-1, 3, 'blog', 'What to put in a project wrap-up', 'published', 'published', NULL, 'https://smallstudio.example/blog/project-wrap-up'),
  (-1, 4, 'podcast', 'Ep 23: Subscriptions for designers with Lena Okoro', 'drafted', 'drafted', 'Edit is done, show notes are still missing.', NULL),
  (0, 0, 'linkedin', 'Monday note: what I am shipping this week', 'published', 'scheduled', NULL, NULL),
  (0, 1, 'newsletter', 'Issue 43: A calmer plan for busy weeks', 'published', 'scheduled', 'Lead with the calendar screenshot. Link the template at the end.', 'https://smallstudio.example/letters/43'),
  (0, 1, 'linkedin', 'Why my proposals have three options', 'published', 'scheduled', NULL, NULL),
  (0, 2, 'video', 'Walkthrough: turning a call into a scope', 'published', 'drafted', 'Screen recording is done. Voiceover on Tuesday.', NULL),
  (0, 3, 'blog', 'A simple way to price rush work', 'published', 'drafted', 'Draft is at 600 words. Add the rush fee table.', 'https://docs.smallstudio.example/drafts/rush-work'),
  (0, 4, 'linkedin', 'Carousel: red flags in a brief', 'published', 'drafted', NULL, NULL),
  (0, 4, 'podcast', 'Ep 24: Finding the first retainer with Abel Mwangi', 'published', 'scheduled', NULL, 'https://smallstudio.example/podcast/24'),
  (1, 0, 'linkedin', 'Pricing week: the mistake I made for two years', 'published', 'drafted', NULL, NULL),
  (1, 1, 'newsletter', 'Issue 44: The pricing issue', 'published', 'drafted', NULL, NULL),
  (1, 2, 'newsletter', 'Pricing guide launch email', 'published', 'scheduled', 'Goes out an hour after the guide is live.', NULL),
  (1, 2, 'linkedin', 'Pricing week: the guide is out', 'published', 'drafted', NULL, NULL),
  (1, 2, 'blog', 'The pricing guide: fixed fees for small studios', 'published', 'drafted', 'The long one. Publish at nine, then send the launch email.', 'https://docs.smallstudio.example/drafts/pricing-guide'),
  (1, 2, 'video', 'Explainer: three ways to price a project', 'published', 'idea', NULL, NULL),
  (1, 2, 'podcast', 'Bonus: listener questions on pricing', 'published', 'idea', 'Collect questions from the newsletter replies.', NULL),
  (1, 4, 'podcast', 'Ep 25: Pricing mistakes with Ines Duarte', 'published', 'drafted', NULL, NULL),
  (2, 0, 'linkedin', 'Lessons from thirty discovery calls', 'published', 'idea', NULL, NULL),
  (2, 1, 'newsletter', 'Issue 45: What I am changing next quarter', 'published', 'idea', NULL, NULL),
  (2, 3, 'blog', 'My quarterly client review template', 'published', 'idea', NULL, NULL),
  (2, 4, 'video', 'Short: how I plan a quarter', 'dropped', 'dropped', 'Dropped: the review template post covers it.', NULL),
  (3, 1, 'newsletter', 'Issue 46: The review issue', 'published', 'idea', NULL, NULL),
  (3, 2, 'linkedin', 'Carousel: twelve lessons from twelve clients', 'published', 'idea', NULL, NULL),
  (3, 4, 'podcast', 'Ep 26: A quarter in review, solo edition', 'published', 'idea', NULL, NULL),
  (4, 1, 'newsletter', 'Issue 47: Goals I am not setting', 'published', 'idea', NULL, NULL),
  (4, 3, 'blog', 'Planning a quarter on one page', 'published', 'idea', NULL, NULL),
  (5, 1, 'newsletter', 'Issue 48: What I am testing next', 'published', 'idea', NULL, NULL),
  (5, 4, 'podcast', 'Ep 27: Season opener', 'published', 'idea', NULL, NULL);

INSERT INTO calendar_items (calendar_key, title, on_date, category_key, status_key, notes, url, created_at, updated_at)
SELECT '[[calendar_key]]', p.title, p.on_date, p.category, p.status, p.notes, p.url, p.created_at,
       CASE WHEN p.status = 'published' THEN p.on_date + time '09:30' ELSE p.created_at + interval '2 days' END
FROM (
  SELECT s.n, s.title, s.category, s.notes, s.url, d.on_date,
         CASE WHEN d.on_date < current_date THEN s.past ELSE s.ahead END AS status,
         now() - interval '50 days' + s.n * interval '11 minutes' AS created_at
  FROM seed s
  CROSS JOIN LATERAL (SELECT date_trunc('week', current_date)::date + s.week * 7 + s.dow AS on_date) d
) p
ORDER BY p.n;
