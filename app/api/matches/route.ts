import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/matches - Listar matches
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const tournamentId = searchParams.get('tournament_id');
        const status = searchParams.get('status');

        const supabase = createServerClient();
        let query = supabase
            .from('matches')
            .select(`
        *,
        tournaments (id, name),
        match_statuses (status_name),
        match_participants (
          id,
          team_id,
          participant_order,
          score,
          teams (id, name, logo_url)
        )
      `)
            .order('scheduled_time', { ascending: true });

        if (tournamentId) {
            query = query.eq('tournament_id', tournamentId);
        }

        if (status) {
            query = query.eq('match_statuses.status_name', status);
        }

        const { data, error } = await query;

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch matches', 500);
    }
}

// POST /api/matches - Crear match (solo admin)
export async function POST(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const {
            tournament_id,
            round_number,
            match_order,
            scheduled_time,
            status_id,
            team1_id,
            team2_id,
        } = await request.json();

        if (!tournament_id || !round_number || !status_id) {
            return errorResponse('tournament_id, round_number, and status_id are required');
        }

        const supabase = createServerClient();

        // Crear el match
        const { data: match, error: matchError } = await supabase
            .from('matches')
            .insert({
                tournament_id,
                round_number,
                match_order,
                scheduled_time,
                status_id,
            })
            .select()
            .single();

        if (matchError) {
            return errorResponse(matchError.message);
        }

        // Agregar participantes si se proporcionaron
        if (team1_id || team2_id) {
            const participants = [];

            if (team1_id) {
                participants.push({
                    match_id: match.id,
                    team_id: team1_id,
                    participant_order: 1,
                    score: 0,
                });
            }

            if (team2_id) {
                participants.push({
                    match_id: match.id,
                    team_id: team2_id,
                    participant_order: 2,
                    score: 0,
                });
            }

            if (participants.length > 0) {
                await supabase.from('match_participants').insert(participants);
            }
        }

        return successResponse(match, 'Match created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create match', 500);
    }
}
