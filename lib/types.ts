// Database Types
export interface Profile {
    id: number;
    auth_id: string;
    username: string;
    avatar_url?: string;
    created_at: string;
    updated_at: string;
}

export interface Game {
    id: number;
    name: string;
    description?: string;
    logo_url?: string;
    created_at: string;
}

export interface Team {
    id: number;
    name: string;
    logo_url?: string;
    game_id: number;
    created_at: string;
}

export interface TeamMember {
    id: number;
    team_id: number;
    user_id: number;
    join_date: string;
    is_captain: boolean;
}

export interface Tournament {
    id: number;
    name: string;
    description?: string;
    game_id: number;
    start_date?: string;
    end_date?: string;
    max_teams?: number;
    registration_rules?: string;
    status_id: number;
    created_by: number;
    created_at: string;
    updated_at: string;
}

export interface TournamentRegistration {
    id: number;
    tournament_id: number;
    team_id: number;
    registered_at: string;
    status_id: number;
}

export interface Match {
    id: number;
    tournament_id: number;
    round_number: number;
    match_order?: number;
    scheduled_time?: string;
    status_id: number;
    created_at: string;
}

export interface MatchParticipant {
    id: number;
    match_id: number;
    team_id: number;
    participant_order: number;
    score: number;
}

export interface News {
    id: number;
    title: string;
    content: string;
    author_id: number;
    tournament_id?: number;
    is_published: boolean;
    created_at: string;
    updated_at: string;
}

export interface ForumPost {
    id: number;
    title: string;
    content: string;
    author_id: number;
    category_id?: number;
    tournament_id?: number;
    is_pinned: boolean;
    is_locked: boolean;
    created_at: string;
    updated_at: string;
}

export interface ForumComment {
    id: number;
    content: string;
    author_id: number;
    post_id: number;
    parent_comment_id?: number;
    created_at: string;
    updated_at: string;
}

export interface Pickem {
    id: number;
    title: string;
    description?: string;
    tournament_id: number;
    closes_at: string;
    created_by: number;
    created_at: string;
}

export interface PickemQuestion {
    id: number;
    pickem_id: number;
    question_text: string;
    question_order: number;
}

export interface PickemOption {
    id: number;
    question_id: number;
    option_text: string;
    is_correct: boolean;
    option_order?: number;
}

export interface PickemResponse {
    id: number;
    question_id: number;
    user_id: number;
    option_id: number;
    responded_at: string;
}

// API Response Types
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
