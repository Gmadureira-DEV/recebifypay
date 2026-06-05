-- Migration to add cancel_at_period_end column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean DEFAULT false;
