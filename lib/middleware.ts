import { NextResponse } from 'next/server';
import { getAuthUser, isAdmin } from './supabase';

export async function requireAuth(request: Request) {
    const user = await getAuthUser(request);

    if (!user) {
        return NextResponse.json(
            { success: false, error: 'Unauthorized' },
            { status: 401 }
        );
    }

    return user;
}

export async function requireAdmin(request: Request) {
    const user = await getAuthUser(request);

    if (!user) {
        return NextResponse.json(
            { success: false, error: 'Unauthorized' },
            { status: 401 }
        );
    }

    const adminStatus = await isAdmin(user.id);

    if (!adminStatus) {
        return NextResponse.json(
            { success: false, error: 'Forbidden - Admin access required' },
            { status: 403 }
        );
    }

    return user;
}

export function successResponse<T>(data: T, message?: string) {
    return NextResponse.json({
        success: true,
        data,
        message
    });
}

export function errorResponse(error: string, status: number = 400) {
    return NextResponse.json({
        success: false,
        error
    }, { status });
}
