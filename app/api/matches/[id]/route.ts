import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/matches/[id] - Obtener match por ID
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('matches')
            .select(`
        *,
        tournaments (id, name, games (id, name)),
        match_statuses (id, status_name),
        match_participants (
          id,
          team_id,
          participant_order,
          score,
          teams (id, name, logo_url)
        )
      `)
            .eq('id', params.id)
            .single();

        if (error) {
            return errorResponse(error.message, 404);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch match', 500);
    }
}

// PUT /api/matches/[id] - Actualizar match (solo admin)
export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const {
            round_number,
            match_order,
            scheduled_time,
            status_id,
            team1_score,
            team2_score,
        } = await request.json();

        const supabase = createServerClient();

        // Actualizar el match
        const updateData: any = {};
        if (round_number !== undefined) updateData.round_number = round_number;
        if (match_order !== undefined) updateData.match_order = match_order;
        if (scheduled_time !== undefined) updateData.scheduled_time = scheduled_time;
        if (status_id) updateData.status_id = status_id;

        const { data, error } = await supabase
            .from('matches')
            .update(updateData)
            .eq('id', params.id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        // Actualizar scores si se proporcionaron
        if (team1_score !== undefined || team2_score !== undefined) {
            if (team1_score !== undefined) {
                await supabase
                    .from('match_participants')
                    .update({ score: team1_score })
                    .eq('match_id', params.id)
                    .eq('participant_order', 1);
            }

            if (team2_score !== undefined) {
                await supabase
                    .from('match_participants')
                    .update({ score: team2_score })
                    .eq('match_id', params.id)
                    .eq('participant_order', 2);
            }
        }

        return successResponse(data, 'Match updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update match', 500);
    }
}

// DELETE /api/matches/[id] - Eliminar match (solo admin)
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const supabase = createServerClient();

        const { error } = await supabase
            .from('matches')
            .delete()
            .eq('id', params.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Match deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete match', 500);
    }
}
