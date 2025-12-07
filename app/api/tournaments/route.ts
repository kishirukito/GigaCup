import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/tournaments - Listar torneos
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status');
        const gameId = searchParams.get('game_id');

        const supabase = createServerClient();
        let query = supabase
            .from('tournaments')
            .select(`
        *,
        games (id, name, logo_url),
        tournament_statuses (status_name),
        profiles!tournaments_created_by_fkey (id, username, avatar_url)
      `)
            .order('created_at', { ascending: false });

        if (status) {
            query = query.eq('tournament_statuses.status_name', status);
        }

        if (gameId) {
            query = query.eq('game_id', gameId);
        }

        const { data, error } = await query;

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch tournaments', 500);
    }
}

// POST /api/tournaments - Crear torneo (solo admin)
export async function POST(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        const {
            name,
            description,
            game_id,
            start_date,
            end_date,
            max_teams,
            registration_rules,
            status_id,
        } = await request.json();

        if (!name || !game_id || !status_id) {
            return errorResponse('Name, game_id, and status_id are required');
        }

        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('tournaments')
            .insert({
                name,
                description,
                game_id,
                start_date,
                end_date,
                max_teams,
                registration_rules,
                status_id,
                created_by: profileId,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Tournament created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create tournament', 500);
    }
}
