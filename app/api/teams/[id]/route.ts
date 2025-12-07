import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/teams/[id] - Obtener equipo por ID
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('teams')
            .select(`
        *,
        games (id, name, logo_url, description),
        team_members (
          id,
          user_id,
          is_captain,
          join_date,
          profiles (id, username, avatar_url)
        )
      `)
            .eq('id', params.id)
            .single();

        if (error) {
            return errorResponse(error.message, 404);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch team', 500);
    }
}

// PUT /api/teams/[id] - Actualizar equipo (solo capitán)
export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        const supabase = createServerClient();

        // Verificar que el usuario es capitán
        const { data: membership, error: memberError } = await supabase
            .from('team_members')
            .select('is_captain')
            .eq('team_id', params.id)
            .eq('user_id', profileId)
            .single();

        if (memberError || !membership?.is_captain) {
            return errorResponse('Only team captains can update teams', 403);
        }

        const { name, logo_url } = await request.json();

        const updateData: any = {};
        if (name) updateData.name = name;
        if (logo_url !== undefined) updateData.logo_url = logo_url;

        const { data, error } = await supabase
            .from('teams')
            .update(updateData)
            .eq('id', params.id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Team updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update team', 500);
    }
}

// DELETE /api/teams/[id] - Eliminar equipo (solo capitán)
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        const supabase = createServerClient();

        // Verificar que el usuario es capitán
        const { data: membership, error: memberError } = await supabase
            .from('team_members')
            .select('is_captain')
            .eq('team_id', params.id)
            .eq('user_id', profileId)
            .single();

        if (memberError || !membership?.is_captain) {
            return errorResponse('Only team captains can delete teams', 403);
        }

        const { error } = await supabase
            .from('teams')
            .delete()
            .eq('id', params.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Team deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete team', 500);
    }
}
