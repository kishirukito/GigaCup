import { NextResponse } from 'next/server';
import { createServerClient, getProfileId, isAdmin } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/news/[id] - Obtener noticia por ID
export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('news')
            .select(`
        *,
        profiles!news_author_id_fkey (id, username, avatar_url),
        tournaments (id, name)
      `)
            .eq('id', params.id)
            .single();

        if (error) {
            return errorResponse(error.message, 404);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch news', 500);
    }
}

// PUT /api/news/[id] - Actualizar noticia (autor o admin)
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
        const { data: newsItem } = await supabase
            .from('news')
            .select('author_id')
            .eq('id', params.id)
            .single();

        const userIsAdmin = await isAdmin(user.id);

        if (!newsItem || (newsItem.author_id !== profileId && !userIsAdmin)) {
            return errorResponse('Forbidden', 403);
        }

        const { title, content, tournament_id, is_published } = await request.json();

        const updateData: any = {};
        if (title) updateData.title = title;
        if (content) updateData.content = content;
        if (tournament_id !== undefined) updateData.tournament_id = tournament_id;
        if (is_published !== undefined) updateData.is_published = is_published;

        const { data, error } = await supabase
            .from('news')
            .update(updateData)
            .eq('id', params.id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'News updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update news', 500);
    }
}

// DELETE /api/news/[id] - Eliminar noticia (autor o admin)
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
        const { data: newsItem } = await supabase
            .from('news')
            .select('author_id')
            .eq('id', params.id)
            .single();

        const userIsAdmin = await isAdmin(user.id);

        if (!newsItem || (newsItem.author_id !== profileId && !userIsAdmin)) {
            return errorResponse('Forbidden', 403);
        }

        const { error } = await supabase
            .from('news')
            .delete()
            .eq('id', params.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'News deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete news', 500);
    }
}
