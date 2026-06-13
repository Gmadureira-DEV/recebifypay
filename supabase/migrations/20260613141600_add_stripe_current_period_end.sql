-- Add missing stripe_current_period_end column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS stripe_current_period_end TEXT;
