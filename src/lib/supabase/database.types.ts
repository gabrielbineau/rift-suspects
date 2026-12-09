
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "chatterbox_words": {
                  Row: {
                    "id": string,"player_id": string,"round_id": string,"said": boolean,"sent_at": string,"word": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"player_id": string,"round_id": string,"said"?: boolean,"sent_at": string,"word": string
                  }
                  Update: {
                    "id"?: string,"player_id"?: string,"round_id"?: string,"said"?: boolean,"sent_at"?: string,"word"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chatterbox_words_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chatterbox_words_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"droid_orders": {
                  Row: {
                    "id": string,"player_id": string,"round_id": string,"sent_at": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"player_id": string,"round_id": string,"sent_at": string,"text": string
                  }
                  Update: {
                    "id"?: string,"player_id"?: string,"round_id"?: string,"sent_at"?: string,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "droid_orders_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "droid_orders_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"player_stats": {
                  Row: {
                    "assists": number,"damage": number,"deaths": number,"kills": number,"player_id": string,"round_id": string,"validated_by_host": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "assists"?: number,"damage"?: number,"deaths"?: number,"kills"?: number,"player_id": string,"round_id": string,"validated_by_host"?: boolean
                  }
                  Update: {
                    "assists"?: number,"damage"?: number,"deaths"?: number,"kills"?: number,"player_id"?: string,"round_id"?: string,"validated_by_host"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_stats_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"players": {
                  Row: {
                    "id": string,"is_host": boolean,"joined_at": string,"nickname": string,"room_id": string,"team": string,"total_score": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_host"?: boolean,"joined_at"?: string,"nickname": string,"room_id": string,"team"?: string,"total_score"?: number,"user_id": string
                  }
                  Update: {
                    "id"?: string,"is_host"?: boolean,"joined_at"?: string,"nickname"?: string,"room_id"?: string,"team"?: string,"total_score"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "players_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"role_guesses": {
                  Row: {
                    "guessed_role": string,"round_id": string,"target_id": string,"voter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "guessed_role": string,"round_id": string,"target_id": string,"voter_id": string
                  }
                  Update: {
                    "guessed_role"?: string,"round_id"?: string,"target_id"?: string,"voter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_guesses_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "role_guesses_target_id_fkey"
      columns: ["target_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "role_guesses_voter_id_fkey"
      columns: ["voter_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"rooms": {
                  Row: {
                    "code": string,"created_at": string,"current_round": number,"format": string,"host_id": string,"id": string,"last_activity_at": string,"phase": string,"settings": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"current_round"?: number,"format"?: string,"host_id": string,"id"?: string,"last_activity_at"?: string,"phase"?: string,"settings"?: NonNullable<Json>
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"current_round"?: number,"format"?: string,"host_id"?: string,"id"?: string,"last_activity_at"?: string,"phase"?: string,"settings"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"round_progress": {
                  Row: {
                    "done_at": string,"player_id": string,"round_id": string,"step": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string,"player_id": string,"round_id": string,"step": string
                  }
                  Update: {
                    "done_at"?: string,"player_id"?: string,"round_id"?: string,"step"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "round_progress_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "round_progress_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"round_roles": {
                  Row: {
                    "player_id": string,"role": string,"round_id": string,"secret": Json | null,"seen_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "player_id": string,"role": string,"round_id": string,"secret"?: Json | null,"seen_at"?: string | null
                  }
                  Update: {
                    "player_id"?: string,"role"?: string,"round_id"?: string,"secret"?: Json | null,"seen_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "round_roles_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "round_roles_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"round_scores": {
                  Row: {
                    "breakdown": NonNullable<Json>,"player_id": string,"points": number,"role": string,"round_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "breakdown"?: NonNullable<Json>,"player_id": string,"points": number,"role": string,"round_id": string
                  }
                  Update: {
                    "breakdown"?: NonNullable<Json>,"player_id"?: string,"points"?: number,"role"?: string,"round_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "round_scores_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "round_scores_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"round_teams": {
                  Row: {
                    "duration_seconds": number | null,"result": string | null,"round_id": string,"team": string
                  }
                  ComputedFields: never
                  Insert: {
                    "duration_seconds"?: number | null,"result"?: string | null,"round_id": string,"team": string
                  }
                  Update: {
                    "duration_seconds"?: number | null,"result"?: string | null,"round_id"?: string,"team"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "round_teams_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"rounds": {
                  Row: {
                    "created_at": string,"game_started_at": string | null,"id": string,"number": number,"phase": string,"phase_ends_at": string | null,"room_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"game_started_at"?: string | null,"id"?: string,"number": number,"phase"?: string,"phase_ends_at"?: string | null,"room_id": string
                  }
                  Update: {
                    "created_at"?: string,"game_started_at"?: string | null,"id"?: string,"number"?: number,"phase"?: string,"phase_ends_at"?: string | null,"room_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rounds_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"rule_checks": {
                  Row: {
                    "respected": boolean,"round_id": string,"target_id": string,"voter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "respected": boolean,"round_id": string,"target_id": string,"voter_id": string
                  }
                  Update: {
                    "respected"?: boolean,"round_id"?: string,"target_id"?: string,"voter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rule_checks_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rule_checks_target_id_fkey"
      columns: ["target_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rule_checks_voter_id_fkey"
      columns: ["voter_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "delete_inactive_rooms":
{ Args: { "p_max_idle"?: string }; Returns: number
                           },
"is_own_player":
{ Args: { "p_player_id": string }; Returns: boolean
                           },
"is_room_host":
{ Args: { "p_room_id": string }; Returns: boolean
                           },
"is_room_member":
{ Args: { "p_room_id": string }; Returns: boolean
                           },
"my_next_chatterbox_word_at":
{ Args: { "p_round_id": string }; Returns: string
                           },
"my_next_droid_order_at":
{ Args: { "p_round_id": string }; Returns: string
                           },
"player_in_round_room":
{ Args: { "p_player_id": string,"p_round_id": string }; Returns: boolean
                           },
"round_phase":
{ Args: { "p_round_id": string }; Returns: string
                           },
"round_room_id":
{ Args: { "p_round_id": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
