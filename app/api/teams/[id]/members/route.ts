import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/teams/[id]/members - Listar miembros del equipo
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('team_members')
            .select(`
        *,
        profiles (id, username, avatar_url)
      `)
            .eq('team_id', params.id)
            .order('is_captain', { ascending: false })
            .order('join_date', { ascending: true });

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch team members', 500);
    }
}

// POST /api/teams/[id]/members - Agregar miembro al equipo
export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const { user_id, is_captain } = await request.json();

        if (!user_id) {
            return errorResponse('user_id is required');
        }

        const supabase = createServerClient();
        const profileId = await getProfileId(user.id);

        // Si se intenta agregar como capitán, verificar permisos
        if (is_captain) {
            const { data: membership } = await supabase
                .from('team_members')
                .select('is_captain')
                .eq('team_id', params.id)
                .eq('user_id', profileId)
                .single();

            if (!membership?.is_captain) {
                return errorResponse('Only team captains can add other captains', 403);
            }
        }

        const { data, error } = await supabase
            .from('team_members')
            .insert({
                team_id: params.id,
                user_id,
                is_captain: is_captain || false,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Member added successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to add member', 500);
    }
}

// DELETE /api/teams/[id]/members - Remover miembro del equipo
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const { searchParams } = new URL(request.url);
        const userIdToRemove = searchParams.get('user_id');

        if (!userIdToRemove) {
            return errorResponse('user_id query parameter is required');
        }

        const supabase = createServerClient();
        const profileId = await getProfileId(user.id);

        // Verificar si el usuario es capitán o se está removiendo a sí mismo
        const { data: membership } = await supabase
            .from('team_members')
            .select('is_captain')
            .eq('team_id', params.id)
            .eq('user_id', profileId)
            .single();

        const isSelfRemoval = profileId?.toString() === userIdToRemove;

        if (!membership?.is_captain && !isSelfRemoval) {
            return errorResponse('Only team captains can remove members', 403);
        }

        const { error } = await supabase
            .from('team_members')
            .delete()
            .eq('team_id', params.id)
            .eq('user_id', userIdToRemove);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Member removed successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to remove member', 500);
    }
}
