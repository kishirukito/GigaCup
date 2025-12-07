import { NextResponse } from 'next/server';
import { createServerClient, getProfileId, isAdmin } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/forum/posts/[id] - Obtener post por ID
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('forum_posts')
            .select(`
        *,
        profiles!forum_posts_author_id_fkey (id, username, avatar_url),
        forum_categories (id, name),
        tournaments (id, name)
      `)
            .eq('id', params.id)
            .single();

        if (error) {
            return errorResponse(error.message, 404);
        }

        // Obtener votos
        const { data: votes } = await supabase
            .from('forum_votes')
            .select('vote_type_id, vote_types(type_name)')
            .eq('post_id', params.id)
            .not('post_id', 'is', null);

        const upvotes = votes?.filter((v: any) => v.vote_types?.type_name === 'up').length || 0;
        const downvotes = votes?.filter((v: any) => v.vote_types?.type_name === 'down').length || 0;

        return successResponse({
            ...data,
            upvotes,
            downvotes,
            score: upvotes - downvotes,
        });
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch post', 500);
    }
}

// PUT /api/forum/posts/[id] - Actualizar post (autor o admin)
export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        const supabase = createServerClient();

        // Verificar que el usuario es el autor o admin
        const { data: post } = await supabase
            .from('forum_posts')
            .select('author_id')
            .eq('id', params.id)
            .single();

        const userIsAdmin = await isAdmin(user.id);

        if (!post || (post.author_id !== profileId && !userIsAdmin)) {
            return errorResponse('Forbidden', 403);
        }

        const { title, content, is_pinned, is_locked } = await request.json();

        const updateData: any = {};
        if (title) updateData.title = title;
        if (content) updateData.content = content;

        // Solo admin puede modificar pinned/locked
        if (userIsAdmin) {
            if (is_pinned !== undefined) updateData.is_pinned = is_pinned;
            if (is_locked !== undefined) updateData.is_locked = is_locked;
        }

        const { data, error } = await supabase
            .from('forum_posts')
            .update(updateData)
            .eq('id', params.id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Post updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update post', 500);
    }
}

// DELETE /api/forum/posts/[id] - Eliminar post (autor o admin)
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        const supabase = createServerClient();

        // Verificar que el usuario es el autor o admin
        const { data: post } = await supabase
            .from('forum_posts')
            .select('author_id')
            .eq('id', params.id)
            .single();

        const userIsAdmin = await isAdmin(user.id);

        if (!post || (post.author_id !== profileId && !userIsAdmin)) {
            return errorResponse('Forbidden', 403);
        }

        const { error } = await supabase
            .from('forum_posts')
            .delete()
            .eq('id', params.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Post deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete post', 500);
    }
}
