import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ympgxjaadfwwukvzjopo.supabase.co';
const supabaseKey = 'sb_publishable_qQqtl6m65oecXXmN-OX84Q_ZIIMb1dn';

export const supabase = createClient(supabaseUrl, supabaseKey);