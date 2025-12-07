import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/forum/posts/[id]/comments - Listar comentarios del post
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('forum_comments')
            .select(`
        *,
        profiles!forum_comments_author_id_fkey (id, username, avatar_url)
      `)
            .eq('post_id', params.id)
            .order('created_at', { ascending: true });

        if (error) {
            return errorResponse(error.message);
        }

        // Obtener votos para cada comentario
        const commentsWithVotes = await Promise.all(
            (data || []).map(async (comment) => {
                const { data: votes } = await supabase
                    .from('forum_votes')
                    .select('vote_type_id, vote_types(type_name)')
                    .eq('comment_id', comment.id)
                    .not('comment_id', 'is', null);

                const upvotes = votes?.filter((v: any) => v.vote_types?.type_name === 'up').length || 0;
                const downvotes = votes?.filter((v: any) => v.vote_types?.type_name === 'down').length || 0;

                return {
                    ...comment,
                    upvotes,
                    downvotes,
                    score: upvotes - downvotes,
                };
            })
        );

        return successResponse(commentsWithVotes);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch comments', 500);
    }
}

// POST /api/forum/posts/[id]/comments - Crear comentario
export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const { content, parent_comment_id } = await request.json();

        if (!content) {
            return errorResponse('Content is required');
        }

        const supabase = createServerClient();
        const profileId = await getProfileId(user.id);

        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        const { data, error } = await supabase
            .from('forum_comments')
            .insert({
                content,
                author_id: profileId,
                post_id: params.id,
                parent_comment_id,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Comment created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create comment', 500);
    }
}
