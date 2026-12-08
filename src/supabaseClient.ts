import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://ympgxjaadfwwukvzjopo.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_qQqtl6m65oecXXmN-OX84Q_ZIIMb1dn';

export const supabase = createClient(supabaseUrl, supabaseKey);