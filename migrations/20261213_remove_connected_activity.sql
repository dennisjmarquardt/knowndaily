-- KNOWN Daily no longer imports Strava or Apple Health data.
-- Remove only the integration-owned tables (including any stored provider credentials).
DROP TABLE IF EXISTS public.daily_activity_oauth_states;
DROP TABLE IF EXISTS public.daily_activity_credentials;
DROP TABLE IF EXISTS public.daily_activity_workouts;
DROP TABLE IF EXISTS public.daily_activity_summaries;
DROP TABLE IF EXISTS public.daily_activity_connections;
