import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://gvvpygfqchiattqzokon.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2dnB5Z2ZxY2hpYXR0cXpva29uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgxNDM5ODEsImV4cCI6MjEwMzcxOTk4MX0.wUWkrd-S-U-ODI1RJV1E0afhS64sqNNrSdTew4dtuUo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
