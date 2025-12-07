import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { successResponse, errorResponse } from '@/lib/middleware';

export async function POST(request: Request) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return errorResponse('Email and password are required');
        }

        const supabase = createServerClient();

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            return errorResponse(error.message, 401);
        }

        return successResponse(
            {
                user: data.user,
                session: data.session,
                access_token: data.session?.access_token,
            },
            'Login successful'
        );
    } catch (error: any) {
        return errorResponse(error.message || 'Login failed', 500);
    }
}
