import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { successResponse, errorResponse } from '@/lib/middleware';

// GET /api/tournaments/[id]/registrations - Listar inscripciones del torneo
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('tournament_registrations')
            .select(`
        *,
        teams (
          id,
          name,
          logo_url,
          games (id, name)
        ),
        registration_statuses (status_name)
      `)
            .eq('tournament_id', params.id)
            .order('registered_at', { ascending: false });

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch registrations', 500);
    }
}
