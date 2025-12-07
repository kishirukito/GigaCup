import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/forum/posts - Listar posts del foro
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const categoryId = searchParams.get('category_id');
        const tournamentId = searchParams.get('tournament_id');
        const sortBy = searchParams.get('sort') || 'new'; // new, top, hot

        const supabase = createServerClient();

        let query = supabase
            .from('forum_posts')
            .select(`
        *,
        profiles!forum_posts_author_id_fkey (id, username, avatar_url),
        forum_categories (id, name),
        tournaments (id, name)
      `);

        if (categoryId) {
            query = query.eq('category_id', categoryId);
        }

        if (tournamentId) {
            query = query.eq('tournament_id', tournamentId);
        }

        // Ordenar según el parámetro
        if (sortBy === 'new') {
            query = query.order('created_at', { ascending: false });
        } else {
            query = query.order('created_at', { ascending: false });
        }

        const { data, error } = await query;

        if (error) {
            return errorResponse(error.message);
        }

        // Obtener conteo de comentarios y votos para cada post
        const postsWithStats = await Promise.all(
            (data || []).map(async (post) => {
                const { count: commentCount } = await supabase
                    .from('forum_comments')
                    .select('*', { count: 'exact', head: true })
                    .eq('post_id', post.id);

                const { data: votes } = await supabase
                    .from('forum_votes')
                    .select('vote_type_id, vote_types(type_name)')
                    .eq('post_id', post.id)
                    .not('post_id', 'is', null);

                const upvotes = votes?.filter((v: any) => v.vote_types?.type_name === 'up').length || 0;
                const downvotes = votes?.filter((v: any) => v.vote_types?.type_name === 'down').length || 0;

                return {
                    ...post,
                    comment_count: commentCount || 0,
                    upvotes,
                    downvotes,
                    score: upvotes - downvotes,
                };
            })
        );

        return successResponse(postsWithStats);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch forum posts', 500);
    }
}

// POST /api/forum/posts - Crear post
export async function POST(request: Request) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const { title, content, category_id, tournament_id } = await request.json();

        if (!title || !content) {
            return errorResponse('Title and content are required');
        }

        const supabase = createServerClient();

        // Obtener profile_id
        const { data: profile } = await supabase
            .from('profiles')
            .select('id')
            .eq('auth_id', user.id)
            .single();

        if (!profile) {
            return errorResponse('Profile not found', 404);
        }

        const { data, error } = await supabase
            .from('forum_posts')
            .insert({
                title,
                content,
                author_id: profile.id,
                category_id,
                tournament_id,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Post created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create post', 500);
    }
}
