import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/pickems - Listar pick'ems
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const tournamentId = searchParams.get('tournament_id');

        const supabase = createServerClient();
        let query = supabase
            .from('pickems')
            .select(`
        *,
        tournaments (id, name),
        profiles!pickems_created_by_fkey (id, username)
      `)
            .order('created_at', { ascending: false });

        if (tournamentId) {
            query = query.eq('tournament_id', tournamentId);
        }

        const { data, error } = await query;

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch pick\'ems', 500);
    }
}

// POST /api/pickems - Crear pick'em (solo admin)
export async function POST(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        const { title, description, tournament_id, closes_at, questions } = await request.json();

        if (!title || !tournament_id || !closes_at || !questions || !Array.isArray(questions)) {
            return errorResponse('title, tournament_id, closes_at, and questions array are required');
        }

        const supabase = createServerClient();

        // Crear el pick'em
        const { data: pickem, error: pickemError } = await supabase
            .from('pickems')
            .insert({
                title,
                description,
                tournament_id,
                closes_at,
                created_by: profileId,
            })
            .select()
            .single();

        if (pickemError) {
            return errorResponse(pickemError.message);
        }

        // Crear las preguntas y opciones
        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];

            const { data: questionData, error: questionError } = await supabase
                .from('pickem_questions')
                .insert({
                    pickem_id: pickem.id,
                    question_text: question.question_text,
                    question_order: i + 1,
                })
                .select()
                .single();

            if (questionError) {
                // Rollback: eliminar el pick'em
                await supabase.from('pickems').delete().eq('id', pickem.id);
                return errorResponse(questionError.message);
            }

            // Crear opciones
            if (question.options && Array.isArray(question.options)) {
                const optionsToInsert = question.options.map((opt: any, idx: number) => ({
                    question_id: questionData.id,
                    option_text: opt.option_text,
                    is_correct: opt.is_correct || false,
                    option_order: idx + 1,
                }));

                await supabase.from('pickem_options').insert(optionsToInsert);
            }
        }

        return successResponse(pickem, 'Pick\'em created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create pick\'em', 500);
    }
}
