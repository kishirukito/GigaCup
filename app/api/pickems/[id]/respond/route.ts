import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// POST /api/pickems/[id]/respond - Responder a un pick'em
export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        const { responses } = await request.json();

        if (!responses || !Array.isArray(responses)) {
            return errorResponse('responses array is required');
        }

        const supabase = createServerClient();

        // Verificar que el pick'em no haya cerrado
        const { data: pickem } = await supabase
            .from('pickems')
            .select('closes_at')
            .eq('id', params.id)
            .single();

        if (!pickem) {
            return errorResponse('Pick\'em not found', 404);
        }

        if (new Date(pickem.closes_at) < new Date()) {
            return errorResponse('Pick\'em has closed', 400);
        }

        // Insertar o actualizar respuestas
        const results = [];

        for (const response of responses) {
            const { question_id, option_id } = response;

            if (!question_id || !option_id) {
                continue;
            }

            // Verificar si ya respondió esta pregunta
            const { data: existing } = await supabase
                .from('pickem_responses')
                .select('id')
                .eq('question_id', question_id)
                .eq('user_id', profileId)
                .single();

            if (existing) {
                // Actualizar respuesta existente
                const { data, error } = await supabase
                    .from('pickem_responses')
                    .update({ option_id })
                    .eq('id', existing.id)
                    .select()
                    .single();

                if (!error) results.push(data);
            } else {
                // Crear nueva respuesta
                const { data, error } = await supabase
                    .from('pickem_responses')
                    .insert({
                        question_id,
                        user_id: profileId,
                        option_id,
                    })
                    .select()
                    .single();

                if (!error) results.push(data);
            }
        }

        return successResponse(results, 'Responses submitted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to submit responses', 500);
    }
}
