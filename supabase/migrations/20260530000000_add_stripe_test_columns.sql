-- Migration to add Stripe test tracking columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS stripe_test_customer_id text,
  ADD COLUMN IF NOT EXISTS stripe_test_subscription_id text;
