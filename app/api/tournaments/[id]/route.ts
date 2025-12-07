import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/tournaments/[id] - Obtener torneo por ID
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('tournaments')
            .select(`
        *,
        games (id, name, logo_url, description),
        tournament_statuses (id, status_name),
        profiles!tournaments_created_by_fkey (id, username, avatar_url)
      `)
            .eq('id', params.id)
            .single();

        if (error) {
            return errorResponse(error.message, 404);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch tournament', 500);
    }
}

// PUT /api/tournaments/[id] - Actualizar torneo (solo admin)
export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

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

        const supabase = createServerClient();

        const updateData: any = {};
        if (name) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (game_id) updateData.game_id = game_id;
        if (start_date !== undefined) updateData.start_date = start_date;
        if (end_date !== undefined) updateData.end_date = end_date;
        if (max_teams !== undefined) updateData.max_teams = max_teams;
        if (registration_rules !== undefined) updateData.registration_rules = registration_rules;
        if (status_id) updateData.status_id = status_id;

        const { data, error } = await supabase
            .from('tournaments')
            .update(updateData)
            .eq('id', params.id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Tournament updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update tournament', 500);
    }
}

// DELETE /api/tournaments/[id] - Eliminar torneo (solo admin)
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const supabase = createServerClient();

        const { error } = await supabase
            .from('tournaments')
            .delete()
            .eq('id', params.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Tournament deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete tournament', 500);
    }
}
