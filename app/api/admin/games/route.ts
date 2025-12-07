import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// GET /api/admin/games - Listar juegos
export async function GET(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('games')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch games', 500);
    }
}

// POST /api/admin/games - Crear juego
export async function POST(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const { name, description, logo_url } = await request.json();

        if (!name) {
            return errorResponse('Name is required');
        }

        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('games')
            .insert({
                name,
                description,
                logo_url,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Game created successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to create game', 500);
    }
}

// PUT /api/admin/games - Actualizar juego
export async function PUT(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const { id, name, description, logo_url } = await request.json();

        if (!id) {
            return errorResponse('Game ID is required');
        }

        const supabase = createServerClient();

        const updateData: any = {};
        if (name) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (logo_url !== undefined) updateData.logo_url = logo_url;

        const { data, error } = await supabase
            .from('games')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Game updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update game', 500);
    }
}

// DELETE /api/admin/games - Eliminar juego
export async function DELETE(request: Request) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return errorResponse('Game ID is required');
        }

        const supabase = createServerClient();

        const { error } = await supabase
            .from('games')
            .delete()
            .eq('id', id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Game deleted successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to delete game', 500);
    }
}
