// Mirrors supabase/migrations/0001_init.sql in the format of `supabase gen types`.
// Regenerate (and overwrite this file) once a database is reachable:
//   npx supabase gen types typescript --local > src/lib/supabase/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: {
      droid_orders: {
        Row: {
          id: string;
          player_id: string;
          round_id: string;
          sent_at: string;
          text: string;
        };
        Insert: {
          id?: string;
          player_id: string;
          round_id: string;
          sent_at: string;
          text: string;
        };
        Update: {
          id?: string;
          player_id?: string;
          round_id?: string;
          sent_at?: string;
          text?: string;
        };
        Relationships: [];
      };
      player_stats: {
        Row: {
          assists: number;
          damage: number;
          deaths: number;
          kills: number;
          player_id: string;
          round_id: string;
          validated_by_host: boolean;
        };
        Insert: {
          assists?: number;
          damage?: number;
          deaths?: number;
          kills?: number;
          player_id: string;
          round_id: string;
          validated_by_host?: boolean;
        };
        Update: {
          assists?: number;
          damage?: number;
          deaths?: number;
          kills?: number;
          player_id?: string;
          round_id?: string;
          validated_by_host?: boolean;
        };
        Relationships: [];
      };
      players: {
        Row: {
          id: string;
          is_host: boolean;
          joined_at: string;
          nickname: string;
          room_id: string;
          team: string;
          total_score: number;
          user_id: string;
        };
        Insert: {
          id?: string;
          is_host?: boolean;
          joined_at?: string;
          nickname: string;
          room_id: string;
          team?: string;
          total_score?: number;
          user_id: string;
        };
        Update: {
          id?: string;
          is_host?: boolean;
          joined_at?: string;
          nickname?: string;
          room_id?: string;
          team?: string;
          total_score?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      role_guesses: {
        Row: {
          guessed_role: string;
          round_id: string;
          target_id: string;
          voter_id: string;
        };
        Insert: {
          guessed_role: string;
          round_id: string;
          target_id: string;
          voter_id: string;
        };
        Update: {
          guessed_role?: string;
          round_id?: string;
          target_id?: string;
          voter_id?: string;
        };
        Relationships: [];
      };
      rooms: {
        Row: {
          code: string;
          created_at: string;
          current_round: number;
          format: string;
          host_id: string;
          id: string;
          phase: string;
          settings: Json;
        };
        Insert: {
          code: string;
          created_at?: string;
          current_round?: number;
          format?: string;
          host_id: string;
          id?: string;
          phase?: string;
          settings?: Json;
        };
        Update: {
          code?: string;
          created_at?: string;
          current_round?: number;
          format?: string;
          host_id?: string;
          id?: string;
          phase?: string;
          settings?: Json;
        };
        Relationships: [];
      };
      round_roles: {
        Row: {
          player_id: string;
          role: string;
          round_id: string;
          secret: Json | null;
          seen_at: string | null;
        };
        Insert: {
          player_id: string;
          role: string;
          round_id: string;
          secret?: Json | null;
          seen_at?: string | null;
        };
        Update: {
          player_id?: string;
          role?: string;
          round_id?: string;
          secret?: Json | null;
          seen_at?: string | null;
        };
        Relationships: [];
      };
      round_scores: {
        Row: {
          breakdown: Json;
          player_id: string;
          points: number;
          role: string;
          round_id: string;
        };
        Insert: {
          breakdown?: Json;
          player_id: string;
          points: number;
          role: string;
          round_id: string;
        };
        Update: {
          breakdown?: Json;
          player_id?: string;
          points?: number;
          role?: string;
          round_id?: string;
        };
        Relationships: [];
      };
      round_teams: {
        Row: {
          duration_seconds: number | null;
          result: string | null;
          round_id: string;
          team: string;
        };
        Insert: {
          duration_seconds?: number | null;
          result?: string | null;
          round_id: string;
          team: string;
        };
        Update: {
          duration_seconds?: number | null;
          result?: string | null;
          round_id?: string;
          team?: string;
        };
        Relationships: [];
      };
      rounds: {
        Row: {
          created_at: string;
          game_started_at: string | null;
          id: string;
          number: number;
          phase: string;
          phase_ends_at: string | null;
          room_id: string;
        };
        Insert: {
          created_at?: string;
          game_started_at?: string | null;
          id?: string;
          number: number;
          phase?: string;
          phase_ends_at?: string | null;
          room_id: string;
        };
        Update: {
          created_at?: string;
          game_started_at?: string | null;
          id?: string;
          number?: number;
          phase?: string;
          phase_ends_at?: string | null;
          room_id?: string;
        };
        Relationships: [];
      };
      rule_checks: {
        Row: {
          respected: boolean;
          round_id: string;
          target_id: string;
          voter_id: string;
        };
        Insert: {
          respected: boolean;
          round_id: string;
          target_id: string;
          voter_id: string;
        };
        Update: {
          respected?: boolean;
          round_id?: string;
          target_id?: string;
          voter_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_own_player: { Args: { p_player_id: string }; Returns: boolean };
      is_room_host: { Args: { p_room_id: string }; Returns: boolean };
      is_room_member: { Args: { p_room_id: string }; Returns: boolean };
      player_in_round_room: {
        Args: { p_player_id: string; p_round_id: string };
        Returns: boolean;
      };
      round_phase: { Args: { p_round_id: string }; Returns: string };
      round_room_id: { Args: { p_round_id: string }; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
