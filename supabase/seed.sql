-- Starting data: the roles and meetings that were in event.ics.
-- Run once after schema.sql (SQL Editor → New query → paste → Run).

insert into public.roles (id, label, leader, show_on_form, sort) values
  ('pastors', 'Pastor (Pastoral Team)', true, true, 0),
  ('ministry-heads', 'Ministry Head, Director or Shadow (incl. in training)', true, true, 1),
  ('emerging-leaders', 'Emerging Leader (MIT, LIT, Planter, Connect Leader)', true, true, 2),
  ('cell-leaders', 'Cell Leader (incl. in training)', true, true, 3),
  ('workers', 'Ministry Worker', false, true, 4),
  ('members', 'Church Member', false, false, 5)
on conflict (id) do nothing;

insert into public.meetings (uid, title, location, description, start_date, start_time, end_date, end_time, rrule, alarm_minutes, audience, sort) values
  ('993475f0-6d2c-487a-ae18-b6b7147305bd@openai', 'Cell Training Development', '', 'Cell Training development.', '2027-01-03', '17:00', '2027-01-03', '18:00', 'FREQ=MONTHLY;BYDAY=1SU,3SU', null, '{cell-leaders}', 0),
  ('7279a8f7-434f-45e4-8e7a-eedeb74573de@openai', 'Leaders Service', '', 'Leadership book teachings and SOM Reviews.', '2027-01-10', '19:00', '2027-01-10', '20:00', 'FREQ=MONTHLY;BYDAY=2SU', null, '{everyone}', 1),
  ('95eaebdf-d763-4bb6-8977-04c1350617a2@openai', 'Denominational Leaders Training', 'In-person', 'Denominational leaders meeting. In-person.', '2027-01-04', '19:00', '2027-01-04', '20:00', 'FREQ=MONTHLY;BYDAY=1MO', null, '{everyone}', 2),
  ('3ddbfef4-d742-499c-b99b-26074ddc36e3@openai', 'Ministry & Workers Training', '', 'Ministry and workers development training.', '2027-01-18', '19:00', '2027-01-18', '20:00', 'FREQ=MONTHLY;BYDAY=3MO', null, '{workers}', 3),
  ('44220031-2fef-43ff-9b0c-3afde5fb8541@openai', 'Emerging Leaders Prayer & Fellowship', '', 'Prayer and fellowship for emerging leaders.', '2027-01-16', '10:00', '2027-01-16', '11:00', 'FREQ=MONTHLY;BYDAY=3SA', null, '{emerging-leaders}', 4),
  ('331308b5-9f73-4af1-b392-c36603096ef1@openai', 'Leaders'' Prayer Summit', '', 'Monthly leadership prayer.', '2027-01-29', '19:00', '2027-01-29', '20:00', 'FREQ=MONTHLY;BYDAY=-1FR', null, '{leaders}', 5),
  ('064a5a8f-e1e7-4ab7-bcbe-888c025dc72e@openai', 'Pastoral Team', '', 'Pastoral Team meeting.', '2027-01-02', '10:00', '2027-01-02', '11:00', 'FREQ=MONTHLY;INTERVAL=3;BYDAY=1SA', null, '{pastors}', 6),
  ('f9cc1af3-d523-41c2-840b-300f68ed5636@openai', 'Ministry Heads, Directors & Shadows Meeting', '', 'Meeting for ministry heads, directors and shadows.', '2027-01-09', '10:00', '2027-01-09', '11:00', 'FREQ=MONTHLY;INTERVAL=4;BYDAY=2SA', null, '{ministry-heads}', 7),
  ('8f2dd47d-6557-418f-b055-a58c6c47ab90@openai', 'MIT, LITS, Planters & Connect Leaders', '', 'Meeting for MIT, LITS, planters and connect leaders.', '2027-01-16', '14:00', '2027-01-16', '15:00', 'FREQ=MONTHLY;INTERVAL=2;BYDAY=3SA', null, '{emerging-leaders}', 8),
  ('eb48501b-7045-4892-964f-55feef9fdccf@ics-generator', 'District Meeting', '', 'District meeting for pastors.', '2027-01-23', '10:00', '2027-01-23', '11:00', 'FREQ=MONTHLY;BYDAY=4SA', 1440, '{pastors}', 9)
on conflict (uid) do nothing;
