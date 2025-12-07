import { NextResponse } from 'next/server';
import { createServerClient, getProfileId } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = createServerClient();

        const { data, error } = await supabase
            .from('profiles')
            .select(`
        *,
        user_role_assignments (
          user_roles (
            role_name
          )
        )
      `)
            .eq('id', params.id)
            .single();

        if (error) {
            return errorResponse(error.message, 404);
        }

        return successResponse(data);
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to fetch user', 500);
    }
}

export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const profileId = await getProfileId(user.id);

        // Solo puede actualizar su propio perfil
        if (profileId?.toString() !== params.id) {
            return errorResponse('Forbidden', 403);
        }

        const { username, avatar_url } = await request.json();
        const supabase = createServerClient();

        const updateData: any = {};
        if (username) updateData.username = username;
        if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

        const { data, error } = await supabase
            .from('profiles')
            .update(updateData)
            .eq('id', params.id)
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Profile updated successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to update profile', 500);
    }
}
