import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { successResponse, errorResponse } from '@/lib/middleware';

// GET /api/tournaments/[id]/bracket - Obtener bracket del torneo
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        // Obtener todos los matches del torneo con sus participantes
        const { data: matches, error } = await supabase
            .from('matches')
            .select(`
        *,
        match_statuses (status_name),
        match_participants (
          id,
          team_id,
          participant_order,
          score,
          teams (
            id,
            name,
            logo_url
          )
        )
      `)
            .eq('tournament_id', params.id)
            .order('round_number', { ascending: true })
            .order('match_order', { ascending: true });

        if (error) {
            return errorResponse(error.message);
        }

        // Organizar matches por rondas
        const bracket: any = {};

        matches?.forEach((match) => {
            const roundKey = `round_${match.round_number}`;

            if (!bracket[roundKey]) {
                bracket[roundKey] = [];
            }

            // Organizar participantes
            const participants = match.match_participants as any[];
            const team1 = participants.find((p: any) => p.participant_order === 1);
            const team2 = participants.find((p: any) => p.participant_order === 2);

            bracket[roundKey].push({
                match_id: match.id,
                match_order: match.match_order,
                scheduled_time: match.scheduled_time,
                status: match.match_statuses,
                team1: team1 ? {
                    team_id: team1.team_id,
                    name: team1.teams?.name,
                    logo_url: team1.teams?.logo_url,
                    score: team1.score,
                } : null,
                team2: team2 ? {
                    team_id: team2.team_id,
                    name: team2.teams?.name,
                    logo_url: team2.teams?.logo_url,
                    score: team2.score,
                } : null,
            });
        });

        return successResponse({
            tournament_id: params.id,
            bracket,
            total_rounds: Object.keys(bracket).length,
        });
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch bracket', 500);
    }
}
