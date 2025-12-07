import { NextResponse } from 'next/server';
import { createServerClient, getProfileId, isAdmin } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/news - Listar noticias
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const tournamentId = searchParams.get('tournament_id');
        const published = searchParams.get('published');

        const supabase = createServerClient();
        let query = supabase
            .from('news')
            .select(`
        *,
        profiles!news_author_id_fkey (id, username, avatar_url),
        tournaments (id, name)
      `)
            .order('created_at', { ascending: false });

        // Por defecto, solo mostrar noticias publicadas
        if (published !== 'false') {
            query = query.eq('is_published', true);
        }

        if (tournamentId) {
            query = query.eq('tournament_id', tournamentId);
        }

        const { data, error } = await query;

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch news', 500);
    }
}

// POST /api/news - Crear noticia (requiere autenticación)
export async function POST(request: Request) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);
        if (!profileId) {
            return errorResponse('Profile not found', 404);
        }

        const { title, content, tournament_id, is_published } = await request.json();

        if (!title || !content) {
            return errorResponse('Title and content are required');
        }

        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('news')
            .insert({
                title,
                content,
                author_id: profileId,
                tournament_id,
                is_published: is_published || false,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'News created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create news', 500);
    }
}
