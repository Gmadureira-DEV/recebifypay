-- Fix charges with corrupt years (e.g. 60720) by clamping them to year 2026, preserving original month and day
UPDATE public.charges
SET due_date = make_date(2026, extract(month from due_date)::int, extract(day from due_date)::int)
WHERE due_date IS NOT NULL AND extract(year from due_date) > 3000;
