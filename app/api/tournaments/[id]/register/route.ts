import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// POST /api/tournaments/[id]/register - Registrar equipo en torneo
export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const { team_id } = await request.json();

        if (!team_id) {
            return errorResponse('team_id is required');
        }

        const supabase = createServerClient();
        const profileId = await getProfileId(user.id);

        // Verificar que el usuario es capitán del equipo
        const { data: membership, error: memberError } = await supabase
            .from('team_members')
            .select('is_captain')
            .eq('team_id', team_id)
            .eq('user_id', profileId)
            .single();

        if (memberError || !membership?.is_captain) {
            return errorResponse('Only team captains can register teams', 403);
        }

        // Obtener el status_id para "pending"
        const { data: statusData } = await supabase
            .from('registration_statuses')
            .select('id')
            .eq('status_name', 'pending')
            .single();

        const { data, error } = await supabase
            .from('tournament_registrations')
            .insert({
                tournament_id: params.id,
                team_id,
                status_id: statusData?.id || 1,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Team registered successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to register team', 500);
    }
}
