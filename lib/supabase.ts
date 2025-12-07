import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Cliente para uso en el servidor (API Routes)
export function createServerClient() {
    return createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false,
        },
    });
}

// Cliente para uso en el cliente (componentes)
export function createBrowserClient() {
    return createClient(supabaseUrl, supabaseAnonKey);
}

// Helper para obtener el usuario autenticado desde el token
export async function getAuthUser(request: Request) {
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }

    const token = authHeader.substring(7);
    const supabase = createServerClient();

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        return null;
    }

    return user;
}

// Helper para verificar si el usuario es admin
export async function isAdmin(userId: string) {
    const supabase = createServerClient();

    const { data, error } = await supabase
        .from('profiles')
        .select(`
      id,
      user_role_assignments!inner (
        user_roles!inner (
          role_name
        )
      )
    `)
        .eq('auth_id', userId)
        .single();

    if (error || !data) {
        return false;
    }

    const roles = data.user_role_assignments as any[];
    return roles.some((assignment: any) =>
        assignment.user_roles.role_name === 'admin'
    );
}

// Helper para obtener el profile_id desde auth_id
export async function getProfileId(authId: string) {
    const supabase = createServerClient();

    const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('auth_id', authId)
        .single();

    if (error || !data) {
        return null;
    }

    return data.id;
}
