import { createClient } from '@supabase/supabase-js';


// Everything on Supabase (database + functions)
const supabaseUrl = 'https://mlgoqsxrnxvzopznumrz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1sZ29xc3hybnh2em9wem51bXJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxOTcyNzIsImV4cCI6MjA4ODc3MzI3Mn0.FUCdfh5M-Myo7vL79jX38ItAeMadX7x4eXNyBzeErfA';

const supabase = createClient(supabaseUrl, supabaseKey);


export { supabase };