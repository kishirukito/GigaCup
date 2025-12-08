import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
    try {
        const { email, password, username, avatar_url } = await request.json();

        // Validaciones
        if (!email || !password) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Email y password son requeridos',
                },
                { status: 400 }
            );
        }

        // Crear cliente con service role para evitar problemas de RLS
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseServiceKey) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'SUPABASE_SERVICE_ROLE_KEY no está configurada.',
                },
                { status: 500 }
            );
        }

        const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        });

        console.log('Registrando usuario:', { email, username });

        // Crear usuario en auth.users (esto dispara los triggers automáticos)
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true, // Auto-confirmar email
            user_metadata: {
                username: username || email.split('@')[0],
                avatar_url: avatar_url || null,
            },
        });

        if (authError) {
            console.error('Error al crear usuario:', authError);
            return NextResponse.json(
                {
                    success: false,
                    error: authError.message,
                },
                { status: 400 }
            );
        }

        console.log('Usuario creado en auth.users:', authData.user.id);

        // Esperar un momento para que los triggers se ejecuten
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Obtener el perfil creado automáticamente por el trigger
        const { data: profile, error: profileError } = await supabaseAdmin
            .from('profiles')
            .select(`
                id,
                auth_id,
                username,
                avatar_url,
                created_at
            `)
            .eq('auth_id', authData.user.id)
            .single();

        if (profileError) {
            console.error('Error al obtener perfil:', profileError);
        }

        // El trigger ya asignó el rol 'user' automáticamente
        // No necesitamos hacer nada más

        return NextResponse.json(
            {
                success: true,
                message: 'Usuario registrado exitosamente',
                data: {
                    user: {
                        id: authData.user.id,
                        email: authData.user.email,
                        created_at: authData.user.created_at,
                    },
                    profile: profile,
                },
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error('Error inesperado:', error);
        return NextResponse.json(
            {
                success: false,
                error: error.message,
            },
            { status: 500 }
        );
    }
}