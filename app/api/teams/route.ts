import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/teams - Listar equipos
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const gameId = searchParams.get('game_id');

        const supabase = createServerClient();
        let query = supabase
            .from('teams')
            .select(`
        *,
        games (id, name, logo_url),
        team_members (
          id,
          user_id,
          is_captain,
          profiles (id, username, avatar_url)
        )
      `)
            .order('created_at', { ascending: false });

        if (gameId) {
            query = query.eq('game_id', gameId);
        }

        const { data, error } = await query;

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch teams', 500);
    }
}

// POST /api/teams - Crear equipo
export async function POST(request: Request) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        const { name, logo_url, game_id } = await request.json();

        if (!name || !game_id) {
            return errorResponse('Name and game_id are required');
        }

        const supabase = createServerClient();

        // Crear el equipo
        const { data: team, error: teamError } = await supabase
            .from('teams')
            .insert({
                name,
                logo_url,
                game_id,
            })
            .select()
            .single();

        if (teamError) {
            return errorResponse(teamError.message);
        }

        // Agregar al creador como capitán
        const { error: memberError } = await supabase
            .from('team_members')
            .insert({
                team_id: team.id,
                user_id: profileId,
                is_captain: true,
            });

        if (memberError) {
            // Si falla, eliminar el equipo creado
            await supabase.from('teams').delete().eq('id', team.id);
            return errorResponse(memberError.message);
        }

        return successResponse(team, 'Team created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create team', 500);
    }
}
