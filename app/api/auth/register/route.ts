import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { successResponse, errorResponse } from '@/lib/middleware';

export async function POST(request: Request) {
    try {
        const { email, password, username } = await request.json();

        if (!email || !password || !username) {
            return errorResponse('Email, password, and username are required');
        }

        const supabase = createServerClient();

        // Registrar usuario en Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username,
                },
            },
        });

        if (authError) {
            return errorResponse(authError.message);
        }

        if (!authData.user) {
            return errorResponse('User creation failed');
        }

        // Crear perfil manualmente (por si el trigger no funciona)
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .insert({
                auth_id: authData.user.id,
                username: username,
                avatar_url: null,
            })
            .select()
            .single();

        if (profileError) {
            // Si el perfil ya existe (trigger funcionó), ignorar el error
            if (!profileError.message.includes('duplicate') && !profileError.message.includes('unique')) {
                console.error('Profile creation error:', profileError);
                return errorResponse('Database error saving new user');
            }
        }

        // Obtener el ID del perfil (ya sea recién creado o existente)
        const { data: userProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('auth_id', authData.user.id)
            .single();

        if (userProfile) {
            // Asignar rol por defecto 'user'
            const { data: defaultRole } = await supabase
                .from('user_roles')
                .select('id')
                .eq('role_name', 'user')
                .single();

            if (defaultRole) {
                await supabase
                    .from('user_role_assignments')
                    .insert({
                        user_id: userProfile.id,
                        role_id: defaultRole.id,
                    });
            }
        }

        return successResponse(
            {
                user: authData.user,
                session: authData.session,
            },
            'User registered successfully'
        );
    } catch (error: any) {
        return errorResponse(error.message || 'Registration failed', 500);
    }
}
