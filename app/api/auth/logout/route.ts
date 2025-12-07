import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { requireAuth, successResponse, errorResponse } from '@/lib/middleware';

export async function POST(request: Request) {
    try {
        const user = await requireAuth(request);
        if (user instanceof NextResponse) return user;

        const supabase = createServerClient();

        const { error } = await supabase.auth.signOut();

        if (error) {
            return errorResponse(error.message);
        }

        return successResponse(null, 'Logout successful');
    } catch (error: any) {
        return errorResponse(error.message || 'Logout failed', 500);
    }
}
