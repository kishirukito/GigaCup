--SQL DE SUPABASE
-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABLAS MAESTRAS / DIMENSIONALES
-- =============================================

-- Tabla de usuarios (extiende la autenticación de Supabase)
CREATE TABLE profiles (
    id SERIAL PRIMARY KEY,
    auth_id UUID REFERENCES auth.users(id) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de roles
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    role_name VARCHAR(20) UNIQUE NOT NULL,
    description TEXT
);

-- Tabla de asignación de roles a usuarios
CREATE TABLE user_role_assignments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES profiles(id) ON DELETE CASCADE,
    role_id INTEGER REFERENCES user_roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, role_id)
);

-- Tabla de juegos
CREATE TABLE games (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de estados de torneos
CREATE TABLE tournament_statuses (
    id SERIAL PRIMARY KEY,
    status_name VARCHAR(20) UNIQUE NOT NULL,
    description TEXT
);

-- Tabla de estados de partidos
CREATE TABLE match_statuses (
    id SERIAL PRIMARY KEY,
    status_name VARCHAR(20) UNIQUE NOT NULL,
    description TEXT
);

-- Tabla de estados de inscripción
CREATE TABLE registration_statuses (
    id SERIAL PRIMARY KEY,
    status_name VARCHAR(20) UNIQUE NOT NULL,
    description TEXT
);

-- Tabla de categorías del foro
CREATE TABLE forum_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de tipos de voto
CREATE TABLE vote_types (
    id SERIAL PRIMARY KEY,
    type_name VARCHAR(10) UNIQUE NOT NULL,
    description TEXT
);

-- =============================================
-- TABLAS DE NEGOCIO / HECHOS
-- =============================================

-- Tabla de equipos
CREATE TABLE teams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    logo_url TEXT,
    game_id INTEGER REFERENCES games(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de miembros del equipo (relación muchos a muchos)
CREATE TABLE team_members (
    id SERIAL PRIMARY KEY,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES profiles(id) ON DELETE CASCADE,
    join_date TIMESTAMPTZ DEFAULT NOW(),
    is_captain BOOLEAN DEFAULT FALSE,
    UNIQUE(team_id, user_id)
);

-- Tabla de torneos
CREATE TABLE tournaments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    game_id INTEGER REFERENCES games(id) NOT NULL,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    max_teams INTEGER,
    registration_rules TEXT,
    status_id INTEGER REFERENCES tournament_statuses(id) NOT NULL,
    created_by INTEGER REFERENCES profiles(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de inscripciones a torneos
CREATE TABLE tournament_registrations (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    status_id INTEGER REFERENCES registration_statuses(id) NOT NULL,
    UNIQUE(tournament_id, team_id)
);

-- Tabla de partidos
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL,
    match_order INTEGER,
    scheduled_time TIMESTAMPTZ,
    status_id INTEGER REFERENCES match_statuses(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de participantes en partidos (separada de matches para normalizar)
CREATE TABLE match_participants (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    participant_order INTEGER, -- 1 para team1, 2 para team2
    score INTEGER DEFAULT 0,
    UNIQUE(match_id, participant_order)
);

-- Tabla de noticias
CREATE TABLE news (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    author_id INTEGER REFERENCES profiles(id) NOT NULL,
    tournament_id INTEGER REFERENCES tournaments(id),
    is_published BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de encuestas Pick'em
CREATE TABLE pickems (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    tournament_id INTEGER REFERENCES tournaments(id) NOT NULL,
    closes_at TIMESTAMPTZ NOT NULL,
    created_by INTEGER REFERENCES profiles(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de preguntas Pick'em (separada de las opciones)
CREATE TABLE pickem_questions (
    id SERIAL PRIMARY KEY,
    pickem_id INTEGER REFERENCES pickems(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_order INTEGER NOT NULL
);

-- Tabla de opciones para Pick'em
CREATE TABLE pickem_options (
    id SERIAL PRIMARY KEY,
    question_id INTEGER REFERENCES pickem_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_correct BOOLEAN DEFAULT false,
    option_order INTEGER
);

-- Tabla de respuestas Pick'em
CREATE TABLE pickem_responses (
    id SERIAL PRIMARY KEY,
    question_id INTEGER REFERENCES pickem_questions(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES profiles(id) ON DELETE CASCADE,
    option_id INTEGER REFERENCES pickem_options(id) ON DELETE CASCADE,
    responded_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(question_id, user_id)
);

-- Tabla de posts del foro
CREATE TABLE forum_posts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    author_id INTEGER REFERENCES profiles(id) NOT NULL,
    category_id INTEGER REFERENCES forum_categories(id),
    tournament_id INTEGER REFERENCES tournaments(id),
    is_pinned BOOLEAN DEFAULT false,
    is_locked BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de comentarios del foro
CREATE TABLE forum_comments (
    id SERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    author_id INTEGER REFERENCES profiles(id) NOT NULL,
    post_id INTEGER REFERENCES forum_posts(id) ON DELETE CASCADE,
    parent_comment_id INTEGER REFERENCES forum_comments(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de votos en el foro
CREATE TABLE forum_votes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES profiles(id) ON DELETE CASCADE,
    post_id INTEGER REFERENCES forum_posts(id) ON DELETE CASCADE,
    comment_id INTEGER REFERENCES forum_comments(id) ON DELETE CASCADE,
    vote_type_id INTEGER REFERENCES vote_types(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, post_id, comment_id)
);

-- =============================================
-- DATOS MAESTROS
-- =============================================

-- Insertar roles
INSERT INTO user_roles (role_name, description) VALUES 
('admin', 'Administrador del sistema con acceso completo'),
('player', 'Jugador que puede unirse a equipos y torneos'),
('user', 'Usuario básico que puede participar en foros y pickems');

-- Insertar estados de torneos
INSERT INTO tournament_statuses (status_name, description) VALUES 
('draft', 'Torneo en borrador'),
('registration', 'Inscripciones abiertas'),
('active', 'Torneo en progreso'),
('completed', 'Torneo finalizado'),
('cancelled', 'Torneo cancelado');

-- Insertar estados de partidos
INSERT INTO match_statuses (status_name, description) VALUES 
('scheduled', 'Partido programado'),
('live', 'Partido en vivo'),
('completed', 'Partido completado'),
('cancelled', 'Partido cancelado'),
('postponed', 'Partido pospuesto');

-- Insertar estados de inscripción
INSERT INTO registration_statuses (status_name, description) VALUES 
('pending', 'Inscripción pendiente de aprobación'),
('approved', 'Inscripción aprobada'),
('rejected', 'Inscripción rechazada'),
('withdrawn', 'Inscripción retirada');

-- Insertar tipos de voto
INSERT INTO vote_types (type_name, description) VALUES 
('up', 'Voto positivo'),
('down', 'Voto negativo');

-- Insertar categorías del foro
INSERT INTO forum_categories (name, description) VALUES 
('General', 'Discusiones generales sobre torneos'),
('Noticias', 'Anuncios y noticias oficiales'),
('Pickem', 'Discusiones sobre predicciones'),
('Soporte', 'Ayuda y soporte técnico');

-- Insertar juegos de ejemplo
INSERT INTO games (name, description) VALUES 
('League of Legends', 'MOBA de 5v5'),
('Valorant', 'Shooter táctico 5v5'),
('Counter-Strike 2', 'Shooter táctico 5v5'),
('Dota 2', 'MOBA de 5v5'),
('Overwatch 2', 'Shooter por equipos');

-- =============================================
-- ÍNDICES PARA MEJORAR RENDIMIENTO
-- =============================================

-- Índices para búsquedas frecuentes
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_auth_id ON profiles(auth_id);
CREATE INDEX idx_teams_name ON teams(name);
CREATE INDEX idx_tournaments_name ON tournaments(name);
CREATE INDEX idx_tournaments_status ON tournaments(status_id);
CREATE INDEX idx_tournaments_dates ON tournaments(start_date, end_date);
CREATE INDEX idx_matches_tournament ON matches(tournament_id);
CREATE INDEX idx_matches_status ON matches(status_id);
CREATE INDEX idx_news_published ON news(is_published, created_at);
CREATE INDEX idx_forum_posts_category ON forum_posts(category_id, created_at);
CREATE INDEX idx_forum_comments_post ON forum_comments(post_id, created_at);
CREATE INDEX idx_pickem_responses_user ON pickem_responses(user_id);
CREATE INDEX idx_team_members_user ON team_members(user_id);

-- Índices para claves foráneas
CREATE INDEX idx_user_role_assignments_user ON user_role_assignments(user_id);
CREATE INDEX idx_user_role_assignments_role ON user_role_assignments(role_id);
CREATE INDEX idx_team_members_team ON team_members(team_id);
CREATE INDEX idx_tournament_registrations_tournament ON tournament_registrations(tournament_id);
CREATE INDEX idx_tournament_registrations_team ON tournament_registrations(team_id);
CREATE INDEX idx_match_participants_match ON match_participants(match_id);
CREATE INDEX idx_match_participants_team ON match_participants(team_id);
CREATE INDEX idx_pickem_questions_pickem ON pickem_questions(pickem_id);
CREATE INDEX idx_pickem_options_question ON pickem_options(question_id);
CREATE INDEX idx_forum_comments_parent ON forum_comments(parent_comment_id);

-- =============================================
-- POLÍTICAS DE SEGURIDAD (RLS)
-- =============================================

-- Habilitar RLS en todas las tablas
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE news ENABLE ROW LEVEL SECURITY;
ALTER TABLE pickems ENABLE ROW LEVEL SECURITY;
ALTER TABLE pickem_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pickem_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE pickem_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_votes ENABLE ROW LEVEL SECURITY;

-- Función para verificar si un usuario es admin
CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM user_role_assignments ura
        JOIN user_roles ur ON ura.role_id = ur.id
        JOIN profiles p ON ura.user_id = p.id
        WHERE p.auth_id = auth.uid() AND ur.role_name = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para obtener el ID del perfil desde auth.uid()
CREATE OR REPLACE FUNCTION get_user_profile_id()
RETURNS INTEGER AS $$
DECLARE
    profile_id INTEGER;
BEGIN
    SELECT id INTO profile_id FROM profiles WHERE auth_id = auth.uid();
    RETURN profile_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Políticas para perfiles
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = auth_id);

-- Políticas para datos maestros (solo lectura para todos)
CREATE POLICY "Everyone can view master data" ON user_roles FOR SELECT USING (true);
CREATE POLICY "Everyone can view tournament statuses" ON tournament_statuses FOR SELECT USING (true);
CREATE POLICY "Everyone can view match statuses" ON match_statuses FOR SELECT USING (true);
CREATE POLICY "Everyone can view registration statuses" ON registration_statuses FOR SELECT USING (true);
CREATE POLICY "Everyone can view games" ON games FOR SELECT USING (true);
CREATE POLICY "Everyone can view forum categories" ON forum_categories FOR SELECT USING (true);
CREATE POLICY "Everyone can view vote types" ON vote_types FOR SELECT USING (true);

-- Políticas para equipos
CREATE POLICY "Everyone can view teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Team captains can update teams" ON teams FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM team_members tm 
        JOIN profiles p ON tm.user_id = p.id 
        WHERE tm.team_id = teams.id AND p.auth_id = auth.uid() AND tm.is_captain = true
    )
);
CREATE POLICY "Admins can manage teams" ON teams FOR ALL USING (is_admin_user());

-- Políticas para miembros de equipo
CREATE POLICY "Everyone can view team members" ON team_members FOR SELECT USING (true);
CREATE POLICY "Users can join teams" ON team_members FOR INSERT WITH CHECK (
    get_user_profile_id() = user_id
);
CREATE POLICY "Users can leave teams" ON team_members FOR DELETE USING (
    get_user_profile_id() = user_id
);
CREATE POLICY "Team captains can manage members" ON team_members FOR ALL USING (
    EXISTS (
        SELECT 1 FROM team_members tm 
        JOIN profiles p ON tm.user_id = p.id 
        WHERE tm.team_id = team_members.team_id AND p.auth_id = auth.uid() AND tm.is_captain = true
    )
);

-- Políticas para torneos
CREATE POLICY "Everyone can view tournaments" ON tournaments FOR SELECT USING (true);
CREATE POLICY "Admins can manage tournaments" ON tournaments FOR ALL USING (is_admin_user());

-- Políticas para noticias
CREATE POLICY "Everyone can view published news" ON news FOR SELECT USING (is_published = true OR is_admin_user() OR get_user_profile_id() = author_id);
CREATE POLICY "Admins and authors can manage news" ON news FOR ALL USING (is_admin_user() OR get_user_profile_id() = author_id);

-- Políticas para pickems
CREATE POLICY "Everyone can view active pickems" ON pickems FOR SELECT USING (closes_at > NOW() OR is_admin_user());
CREATE POLICY "Admins can manage pickems" ON pickems FOR ALL USING (is_admin_user());

-- Políticas para respuestas pickem
CREATE POLICY "Users can view own pickem responses" ON pickem_responses FOR SELECT USING (get_user_profile_id() = user_id);
CREATE POLICY "Users can create pickem responses" ON pickem_responses FOR INSERT WITH CHECK (get_user_profile_id() = user_id);
CREATE POLICY "Admins can view all pickem responses" ON pickem_responses FOR ALL USING (is_admin_user());

-- Políticas para foro
CREATE POLICY "Everyone can view forum posts" ON forum_posts FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create posts" ON forum_posts FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authors and admins can update posts" ON forum_posts FOR UPDATE USING (get_user_profile_id() = author_id OR is_admin_user());
CREATE POLICY "Authors and admins can delete posts" ON forum_posts FOR DELETE USING (get_user_profile_id() = author_id OR is_admin_user());

CREATE POLICY "Everyone can view forum comments" ON forum_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create comments" ON forum_comments FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authors and admins can update comments" ON forum_comments FOR UPDATE USING (get_user_profile_id() = author_id OR is_admin_user());
CREATE POLICY "Authors and admins can delete comments" ON forum_comments FOR DELETE USING (get_user_profile_id() = author_id OR is_admin_user());

-- =============================================
-- FUNCIONES DE APOYO
-- =============================================

-- Función para obtener el rol de un usuario
CREATE OR REPLACE FUNCTION get_user_roles(user_auth_id UUID)
RETURNS TABLE(role_name VARCHAR) AS $$
BEGIN
    RETURN QUERY
    SELECT ur.role_name
    FROM user_role_assignments ura
    JOIN user_roles ur ON ura.role_id = ur.id
    JOIN profiles p ON ura.user_id = p.id
    WHERE p.auth_id = user_auth_id;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para actualizar timestamps
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tournaments_updated_at BEFORE UPDATE ON tournaments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_news_updated_at BEFORE UPDATE ON news FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_forum_posts_updated_at BEFORE UPDATE ON forum_posts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_forum_comments_updated_at BEFORE UPDATE ON forum_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para crear un usuario automáticamente en profiles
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
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para crear perfil automáticamente
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Función para asignar rol por defecto (user)
CREATE OR REPLACE FUNCTION assign_default_role()
RETURNS TRIGGER AS $$
DECLARE
    default_role_id INTEGER;
BEGIN
    SELECT id INTO default_role_id FROM user_roles WHERE role_name = 'user';
    
    INSERT INTO user_role_assignments (user_id, role_id)
    VALUES (NEW.id, default_role_id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para asignar rol por defecto
CREATE TRIGGER assign_default_user_role
    AFTER INSERT ON profiles
    FOR EACH ROW EXECUTE FUNCTION assign_default_role();