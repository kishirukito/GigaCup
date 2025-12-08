import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/admin/users - Obtener todos los usuarios
export async function GET(request: Request) {
    try {
        // Verificar que el usuario sea admin
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const supabase = createServerClient();
        const { searchParams } = new URL(request.url);

        // Parámetros de paginación y filtrado
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const search = searchParams.get('search') || '';
        const role = searchParams.get('role') || '';

        const offset = (page - 1) * limit;

        // Construir query base
        let query = supabase
            .from('profiles')
            .select(`
                id,
                auth_id,
                username,
                avatar_url,
                created_at,
                updated_at,
                user_role_assignments (
                    id,
                    assigned_at,
                    user_roles (
                        id,
                        role_name,
                        description
                    )
                )
            `, { count: 'exact' });

        // Aplicar búsqueda por username
        if (search) {
            query = query.ilike('username', `%${search}%`);
        }

        // Aplicar filtro por rol
        if (role) {
            query = query.filter('user_role_assignments.user_roles.role_name', 'eq', role);
        }

        // Aplicar paginación y ordenamiento
        query = query
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        const { data: profiles, error: profilesError, count } = await query;

        if (profilesError) {
            return errorResponse(profilesError.message);
        }

        // Obtener datos de autenticación para cada usuario
        const usersWithAuth = await Promise.all(
            (profiles || []).map(async (profile) => {
                // Obtener datos de auth.users usando service role
                const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
                const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

                if (!supabaseServiceKey) {
                    // Si no hay service key, devolver solo datos del perfil
                    return {
                        profile_id: profile.id,
                        auth_id: profile.auth_id,
                        username: profile.username,
                        avatar_url: profile.avatar_url,
                        created_at: profile.created_at,
                        updated_at: profile.updated_at,
                        roles: (profile.user_role_assignments as any[])?.map((assignment: any) => ({
                            role_id: assignment.user_roles.id,
                            role_name: assignment.user_roles.role_name,
                            description: assignment.user_roles.description,
                            assigned_at: assignment.assigned_at,
                        })) || [],
                        email: null,
                        email_confirmed_at: null,
                        last_sign_in_at: null,
                    };
                }

                const { createClient } = require('@supabase/supabase-js');
                const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

                const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(profile.auth_id);

                return {
                    profile_id: profile.id,
                    auth_id: profile.auth_id,
                    username: profile.username,
                    avatar_url: profile.avatar_url,
                    created_at: profile.created_at,
                    updated_at: profile.updated_at,
                    roles: (profile.user_role_assignments as any[])?.map((assignment: any) => ({
                        role_id: assignment.user_roles.id,
                        role_name: assignment.user_roles.role_name,
                        description: assignment.user_roles.description,
                        assigned_at: assignment.assigned_at,
                    })) || [],
                    email: authUser?.user?.email || null,
                    email_confirmed_at: authUser?.user?.email_confirmed_at || null,
                    last_sign_in_at: authUser?.user?.last_sign_in_at || null,
                };
            })
        );

        return successResponse({
            users: usersWithAuth,
            pagination: {
                page,
                limit,
                total: count || 0,
                total_pages: Math.ceil((count || 0) / limit),
            },
            filters: {
                search,
                role,
            },
        });
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch users', 500);
    }
}
