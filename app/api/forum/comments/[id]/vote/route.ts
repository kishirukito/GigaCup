import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// POST /api/forum/comments/[id]/vote - Votar en un comentario
export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const { vote_type } = await request.json(); // 'up' or 'down'

        if (!vote_type || !['up', 'down'].includes(vote_type)) {
            return errorResponse('vote_type must be "up" or "down"');
        }

        const supabase = createServerClient();
        const profileId = await getProfileId(user.id);

        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        // Obtener el vote_type_id
        const { data: voteTypeData } = await supabase
            .from('vote_types')
            .select('id')
            .eq('type_name', vote_type)
            .single();

        if (!voteTypeData) {
            return errorResponse('Invalid vote type', 400);
        }

        // Verificar si ya votó
        const { data: existingVote } = await supabase
            .from('forum_votes')
            .select('*')
            .eq('user_id', profileId)
            .eq('comment_id', params.id)
            .is('post_id', null)
            .single();

        if (existingVote) {
            // Si ya votó lo mismo, eliminar el voto
            if (existingVote.vote_type_id === voteTypeData.id) {
                await supabase
                    .from('forum_votes')
                    .delete()
                    .eq('id', existingVote.id);

                return successResponse(null, 'Vote removed');
            } else {
                // Si votó diferente, actualizar
                await supabase
                    .from('forum_votes')
                    .update({ vote_type_id: voteTypeData.id })
                    .eq('id', existingVote.id);

                return successResponse(null, 'Vote updated');
            }
        }

        // Crear nuevo voto
        const { data, error } = await supabase
            .from('forum_votes')
            .insert({
                user_id: profileId,
                post_id: null,
                comment_id: params.id,
                vote_type_id: voteTypeData.id,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Vote registered successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to vote', 500);
    }
}
