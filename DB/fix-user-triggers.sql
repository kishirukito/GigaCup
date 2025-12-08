-- Script para verificar y recrear triggers de usuario
-- Ejecutar en Supabase SQL Editor

-- =============================================
-- PASO 1: Verificar que existan las tablas necesarias
-- =============================================

-- Verificar tabla profiles
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles'
) as profiles_exists;

-- Verificar tabla user_roles
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_roles'
) as user_roles_exists;

-- Verificar tabla user_role_assignments
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_role_assignments'
) as user_role_assignments_exists;

-- =============================================
-- PASO 2: Verificar que existan los roles
-- =============================================

SELECT * FROM user_roles;
-- Deberías ver: admin, player, user

-- Si no existen, créalos:
-- INSERT INTO user_roles (role_name, description) VALUES 
-- ('admin', 'Administrador del sistema con acceso completo'),
-- ('player', 'Jugador que puede unirse a equipos y torneos'),
-- ('user', 'Usuario básico que puede participar en foros y pickems')
-- ON CONFLICT (role_name) DO NOTHING;

-- =============================================
-- PASO 3: Verificar triggers existentes
-- =============================================

SELECT 
    trigger_name,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
AND event_object_table IN ('users', 'profiles');

-- =============================================
-- PASO 4: Recrear función handle_new_user
-- =============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (auth_id, username, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'username', NEW.email),
        NEW.raw_user_meta_data->>'avatar_url'
    );
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log el error pero no fallar
        RAISE WARNING 'Error en handle_new_user: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- PASO 5: Recrear trigger on_auth_user_created
-- =============================================

-- Eliminar trigger si existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Crear trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- PASO 6: Recrear función assign_default_role
-- =============================================

CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS TRIGGER AS $$
DECLARE
    default_role_id INTEGER;
BEGIN
    -- Obtener el ID del rol 'user'
    SELECT id INTO default_role_id FROM user_roles WHERE role_name = 'user';
    
    -- Si existe el rol, asignarlo
    IF default_role_id IS NOT NULL THEN
        INSERT INTO user_role_assignments (user_id, role_id)
        VALUES (NEW.id, default_role_id)
        ON CONFLICT (user_id, role_id) DO NOTHING;
    END IF;
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log el error pero no fallar
        RAISE WARNING 'Error en assign_default_role: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- PASO 7: Recrear trigger assign_default_user_role
-- =============================================

-- Eliminar trigger si existe
DROP TRIGGER IF EXISTS assign_default_user_role ON profiles;

-- Crear trigger
CREATE TRIGGER assign_default_user_role
    AFTER INSERT ON profiles
    FOR EACH ROW EXECUTE FUNCTION public.assign_default_role();

-- =============================================
-- PASO 8: Verificar que los triggers se crearon
-- =============================================

SELECT 
    trigger_name,
    event_object_table,
    action_timing,
    event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
OR event_object_schema = 'auth'
ORDER BY event_object_table, trigger_name;

-- =============================================
-- RESULTADO ESPERADO:
-- =============================================
-- Deberías ver:
-- 1. on_auth_user_created en auth.users (AFTER INSERT)
-- 2. assign_default_user_role en profiles (AFTER INSERT)
