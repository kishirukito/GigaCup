import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/pickems/[id] - Obtener pick'em por ID
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data: pickem, error: pickemError } = await supabase
            .from('pickems')
            .select(`
        *,
        tournaments (id, name),
        profiles!pickems_created_by_fkey (id, username)
      `)
            .eq('id', params.id)
            .single();

        if (pickemError) {
            return errorResponse(pickemError.message, 404);
        }

        // Obtener preguntas con opciones
        const { data: questions, error: questionsError } = await supabase
            .from('pickem_questions')
            .select(`
        *,
        pickem_options (*)
      `)
            .eq('pickem_id', params.id)
            .order('question_order', { ascending: true });

        if (questionsError) {
            return errorResponse(questionsError.message);
        }

        return successResponse({
            ...pickem,
            questions,
        });
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch pick\'em', 500);
    }
}

// DELETE /api/pickems/[id] - Eliminar pick'em (solo admin)
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const supabase = createServerClient();

        const { error } = await supabase
            .from('pickems')
            .delete()
            .eq('id', params.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Pick\'em deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete pick\'em', 500);
    }
}
