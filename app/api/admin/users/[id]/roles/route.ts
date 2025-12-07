import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAdmin, successResponse, errorResponse } from '@/lib/middleware';

// POST /api/admin/users/[id]/roles - Asignar rol a usuario
export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const { role_name } = await request.json();

        if (!role_name) {
            return errorResponse('role_name is required');
        }

        const supabase = createServerClient();

        // Obtener el role_id
        const { data: role } = await supabase
            .from('user_roles')
            .select('id')
            .eq('role_name', role_name)
            .single();

        if (!role) {
            return errorResponse('Role not found', 404);
        }

        // Asignar rol
        const { data, error } = await supabase
            .from('user_role_assignments')
            .insert({
                user_id: params.id,
                role_id: role.id,
            })
            .select()
            .single();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(data, 'Role assigned successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to assign role', 500);
    }
}

// DELETE /api/admin/users/[id]/roles - Remover rol de usuario
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        if (user instanceof NextResponse) return user;

        const { searchParams } = new URL(request.url);
        const roleName = searchParams.get('role_name');

        if (!roleName) {
            return errorResponse('role_name query parameter is required');
        }

        const supabase = createServerClient();

        // Obtener el role_id
        const { data: role } = await supabase
            .from('user_roles')
            .select('id')
            .eq('role_name', roleName)
            .single();

        if (!role) {
            return errorResponse('Role not found', 404);
        }

        const { error } = await supabase
            .from('user_role_assignments')
            .delete()
            .eq('user_id', params.id)
            .eq('role_id', role.id);

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Role removed successfully');
    } catch (error: any) {
        return errorResponse(error.message || 'Failed to remove role', 500);
    }
}
