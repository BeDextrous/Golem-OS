export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      clients: {
        Row: {
          comments: string | null
          billing_type: string
          company: string | null
          contact_id: number | null
          contract_value: number | null
          created_at: string
          currency: string | null
          drive_folder_id: string | null
          drive_folder_url: string | null
          end_date: string | null
          hourly_rate: number | null
          id: number
          latest_update: string | null
          latest_update_at: string | null
          memory_doc_file_id: string | null
          name: string
          notes: string | null
          start_date: string | null
          status: string | null
          updated_at: string
          user_id: string
          workspace_group: string | null
          archived_at: string | null
        }
        Insert: {
          comments?: string | null
          billing_type?: string
          company?: string | null
          contact_id?: number | null
          contract_value?: number | null
          created_at?: string
          currency?: string | null
          drive_folder_id?: string | null
          drive_folder_url?: string | null
          end_date?: string | null
          hourly_rate?: number | null
          id?: number
          latest_update?: string | null
          latest_update_at?: string | null
          memory_doc_file_id?: string | null
          name: string
          notes?: string | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          workspace_group?: string | null
          archived_at?: string | null
        }
        Update: {
          comments?: string | null
          billing_type?: string
          company?: string | null
          contact_id?: number | null
          contract_value?: number | null
          created_at?: string
          currency?: string | null
          drive_folder_id?: string | null
          drive_folder_url?: string | null
          end_date?: string | null
          hourly_rate?: number | null
          id?: number
          latest_update?: string | null
          latest_update_at?: string | null
          memory_doc_file_id?: string | null
          name?: string
          notes?: string | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          workspace_group?: string | null
          archived_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
        ]
      }
      crm: {
        Row: {
          comments: string | null
          company: string | null
          created_at: string
          email: string | null
          id: number
          interaction_log: string | null
          last_contact_date: string | null
          linkedin_url: string | null
          name: string
          pillar: string | null
          role: string | null
          tags: string | null
          updated_at: string
          user_id: string
          archived_at: string | null
          birthday: string | null
          cadence_days: number | null
          contact_type: string | null
          how_met: string | null
          introduced_by: number | null
          next_touch_date: string | null
          phone: string | null
        }
        Insert: {
          comments?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          id?: number
          interaction_log?: string | null
          last_contact_date?: string | null
          linkedin_url?: string | null
          name: string
          pillar?: string | null
          role?: string | null
          tags?: string | null
          updated_at?: string
          user_id: string
          archived_at?: string | null
          birthday?: string | null
          cadence_days?: number | null
          contact_type?: string | null
          how_met?: string | null
          introduced_by?: number | null
          next_touch_date?: string | null
          phone?: string | null
        }
        Update: {
          comments?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          id?: number
          interaction_log?: string | null
          last_contact_date?: string | null
          linkedin_url?: string | null
          name?: string
          pillar?: string | null
          role?: string | null
          tags?: string | null
          updated_at?: string
          user_id?: string
          archived_at?: string | null
          birthday?: string | null
          cadence_days?: number | null
          contact_type?: string | null
          how_met?: string | null
          introduced_by?: number | null
          next_touch_date?: string | null
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_introduced_by_fkey"
            columns: ["introduced_by"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_interactions: {
        Row: {
          created_at: string
          details: string | null
          id: number
          kind: string
          occurred_on: string
          person_id: number
          source: string | null
          source_ref: string | null
          summary: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: number
          kind?: string
          occurred_on?: string
          person_id: number
          source?: string | null
          source_ref?: string | null
          summary: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: number
          kind?: string
          occurred_on?: string
          person_id?: number
          source?: string | null
          source_ref?: string | null
          summary?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_interactions_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_relationships: {
        Row: {
          created_at: string
          id: number
          inverse_type: string
          person_id: number
          related_id: number
          rel_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          inverse_type: string
          person_id: number
          related_id: number
          rel_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          inverse_type?: string
          person_id?: number
          related_id?: number
          rel_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_relationships_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_relationships_related_id_fkey"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_reminders: {
        Row: {
          created_at: string
          done_at: string | null
          due_date: string
          id: number
          person_id: number
          recurrence: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          done_at?: string | null
          due_date: string
          id?: number
          person_id: number
          recurrence?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          done_at?: string | null
          due_date?: string
          id?: number
          person_id?: number
          recurrence?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_reminders_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
        ]
      }
      cross_links: {
        Row: {
          created_at: string
          id: number
          relationship_label: string | null
          source_id: number
          source_table: string
          target_id: number
          target_table: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          relationship_label?: string | null
          source_id: number
          source_table: string
          target_id: number
          target_table: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          relationship_label?: string | null
          source_id?: number
          source_table?: string
          target_id?: number
          target_table?: string
          user_id?: string
        }
        Relationships: []
      }
      deadlines: {
        Row: {
          client_id: number | null
          created_at: string
          due_date: string
          id: number
          project_id: number | null
          source_document_id: number | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          client_id?: number | null
          created_at?: string
          due_date: string
          id?: number
          project_id?: number | null
          source_document_id?: number | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: number | null
          created_at?: string
          due_date?: string
          id?: number
          project_id?: number | null
          source_document_id?: number | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deadlines_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deadlines_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deadlines_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      dextrous_leads: {
        Row: {
          created_at: string
          email: string
          id: number
          message: string | null
          name: string
          source: string | null
          status: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: number
          message?: string | null
          name: string
          source?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: number
          message?: string | null
          name?: string
          source?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credit_scores: {
        Row: {
          archived_at: string | null
          as_of: string
          bureau: string | null
          created_at: string
          id: number
          model: string | null
          notes: string | null
          pillar: string
          score: number
          source: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          as_of?: string
          bureau?: string | null
          created_at?: string
          id?: number
          model?: string | null
          notes?: string | null
          pillar?: string
          score: number
          source?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          as_of?: string
          bureau?: string | null
          created_at?: string
          id?: number
          model?: string | null
          notes?: string | null
          pillar?: string
          score?: number
          source?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debts: {
        Row: {
          comments: string | null
          apr: number | null
          archived_at: string | null
          balance: number
          balance_as_of: string | null
          created_at: string
          credit_limit: number | null
          due_day: number | null
          id: number
          kind: string
          lender: string | null
          min_payment: number | null
          name: string
          notes: string | null
          pillar: string
          source: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          comments?: string | null
          apr?: number | null
          archived_at?: string | null
          balance?: number
          balance_as_of?: string | null
          created_at?: string
          credit_limit?: number | null
          due_day?: number | null
          id?: number
          kind?: string
          lender?: string | null
          min_payment?: number | null
          name: string
          notes?: string | null
          pillar?: string
          source?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comments?: string | null
          apr?: number | null
          archived_at?: string | null
          balance?: number
          balance_as_of?: string | null
          created_at?: string
          credit_limit?: number | null
          due_day?: number | null
          id?: number
          kind?: string
          lender?: string | null
          min_payment?: number | null
          name?: string
          notes?: string | null
          pillar?: string
          source?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      morning_briefs: {
        Row: {
          archived_at: string | null
          brief_date: string
          created_at: string
          id: number
          payload: Json
          source: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          brief_date: string
          created_at?: string
          id?: number
          payload: Json
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          brief_date?: string
          created_at?: string
          id?: number
          payload?: Json
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      finance_briefs: {
        Row: {
          archived_at: string | null
          body: string
          created_at: string
          id: number
          kind: string
          period: string | null
          pillar: string
          source: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          body?: string
          created_at?: string
          id?: number
          kind?: string
          period?: string | null
          pillar?: string
          source?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          body?: string
          created_at?: string
          id?: number
          kind?: string
          period?: string | null
          pillar?: string
          source?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      finances: {
        Row: {
          comments: string | null
          amount: number
          category: string | null
          created_at: string
          entry_date: string
          id: number
          label: string | null
          pillar: string | null
          updated_at: string
          user_id: string
          archived_at: string | null
        }
        Insert: {
          comments?: string | null
          amount: number
          category?: string | null
          created_at?: string
          entry_date?: string
          id?: number
          label?: string | null
          pillar?: string | null
          updated_at?: string
          user_id: string
          archived_at?: string | null
        }
        Update: {
          comments?: string | null
          amount?: number
          category?: string | null
          created_at?: string
          entry_date?: string
          id?: number
          label?: string | null
          pillar?: string | null
          updated_at?: string
          user_id?: string
          archived_at?: string | null
        }
        Relationships: []
      }
      goals: {
        Row: {
          comments: string | null
          area: string | null
          created_at: string
          id: number
          notes: string | null
          pillar: string | null
          status: string | null
          title: string
          updated_at: string
          user_id: string
          archived_at: string | null
        }
        Insert: {
          comments?: string | null
          area?: string | null
          created_at?: string
          id?: number
          notes?: string | null
          pillar?: string | null
          status?: string | null
          title: string
          updated_at?: string
          user_id: string
          archived_at?: string | null
        }
        Update: {
          comments?: string | null
          area?: string | null
          created_at?: string
          id?: number
          notes?: string | null
          pillar?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          archived_at?: string | null
        }
        Relationships: []
      }
      health_entries: {
        Row: {
          comments: string | null
          category: string
          created_at: string
          entry_date: string
          id: number
          label: string | null
          notes: string | null
          source: string | null
          unit: string | null
          updated_at: string
          user_id: string
          value: number | null
        }
        Insert: {
          comments?: string | null
          category: string
          created_at?: string
          entry_date?: string
          id?: number
          label?: string | null
          notes?: string | null
          source?: string | null
          unit?: string | null
          updated_at?: string
          user_id: string
          value?: number | null
        }
        Update: {
          comments?: string | null
          category?: string
          created_at?: string
          entry_date?: string
          id?: number
          label?: string | null
          notes?: string | null
          source?: string | null
          unit?: string | null
          updated_at?: string
          user_id?: string
          value?: number | null
        }
        Relationships: []
      }
      ingestion_log: {
        Row: {
          created_at: string
          detail: Json | null
          id: number
          source: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          detail?: Json | null
          id?: number
          source: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: Json | null
          id?: number
          source?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      integration_cache: {
        Row: {
          data: Json
          fetched_at: string
          id: number
          source: string
          user_id: string
        }
        Insert: {
          data?: Json
          fetched_at?: string
          id?: number
          source: string
          user_id: string
        }
        Update: {
          data?: Json
          fetched_at?: string
          id?: number
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          comments: string | null
          amount: number
          billing_period: string | null
          client_id: number | null
          created_at: string
          currency: string | null
          due_date: string | null
          id: number
          issued_date: string | null
          notes: string | null
          paid_date: string | null
          status: string | null
          updated_at: string
          user_id: string
          wave_invoice_id: string | null
          wave_synced_at: string | null
          wave_view_url: string | null
          archived_at: string | null
        }
        Insert: {
          comments?: string | null
          amount: number
          billing_period?: string | null
          client_id?: number | null
          created_at?: string
          currency?: string | null
          due_date?: string | null
          id?: number
          issued_date?: string | null
          notes?: string | null
          paid_date?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          wave_invoice_id?: string | null
          wave_synced_at?: string | null
          wave_view_url?: string | null
          archived_at?: string | null
        }
        Update: {
          comments?: string | null
          amount?: number
          billing_period?: string | null
          client_id?: number | null
          created_at?: string
          currency?: string | null
          due_date?: string | null
          id?: number
          issued_date?: string | null
          notes?: string | null
          paid_date?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          wave_invoice_id?: string | null
          wave_synced_at?: string | null
          wave_view_url?: string | null
          archived_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          comments: string | null
          company: string
          contact_id: number | null
          created_at: string
          date_applied: string | null
          id: number
          job_url: string | null
          location: string | null
          next_action: string | null
          next_action_date: string | null
          notes: string | null
          remote_type: string | null
          role: string | null
          salary_offer: string | null
          salary_range: string | null
          source: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          comments?: string | null
          company: string
          contact_id?: number | null
          created_at?: string
          date_applied?: string | null
          id?: number
          job_url?: string | null
          location?: string | null
          next_action?: string | null
          next_action_date?: string | null
          notes?: string | null
          remote_type?: string | null
          role?: string | null
          salary_offer?: string | null
          salary_range?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          comments?: string | null
          company?: string
          contact_id?: number | null
          created_at?: string
          date_applied?: string | null
          id?: number
          job_url?: string | null
          location?: string | null
          next_action?: string | null
          next_action_date?: string | null
          notes?: string | null
          remote_type?: string | null
          role?: string | null
          salary_offer?: string | null
          salary_range?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_items: {
        Row: {
          comments: string | null
          content: string | null
          created_at: string
          id: number
          project_id: number | null
          source_url: string | null
          tags: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          comments?: string | null
          content?: string | null
          created_at?: string
          id?: number
          project_id?: number | null
          source_url?: string | null
          tags?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comments?: string | null
          content?: string | null
          created_at?: string
          id?: number
          project_id?: number | null
          source_url?: string | null
          tags?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_memory: {
        Row: {
          client_id: number | null
          content: string
          created_at: string
          embedding: string | null
          id: number
          legal_document_id: number | null
          user_id: string
          archived_at: string | null
        }
        Insert: {
          client_id?: number | null
          content: string
          created_at?: string
          embedding?: string | null
          id?: number
          legal_document_id?: number | null
          user_id: string
          archived_at?: string | null
        }
        Update: {
          client_id?: number | null
          content?: string
          created_at?: string
          embedding?: string | null
          id?: number
          legal_document_id?: number | null
          user_id?: string
          archived_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_memory_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_memory_legal_document_id_fkey"
            columns: ["legal_document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_documents: {
        Row: {
          client_id: number | null
          created_at: string
          drive_file_id: string
          drive_file_url: string | null
          extraction_status: string
          id: number
          ingestion_source: string
          project_id: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          client_id?: number | null
          created_at?: string
          drive_file_id: string
          drive_file_url?: string | null
          extraction_status?: string
          id?: number
          ingestion_source: string
          project_id?: number | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: number | null
          created_at?: string
          drive_file_id?: string
          drive_file_url?: string | null
          extraction_status?: string
          id?: number
          ingestion_source?: string
          project_id?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      links: {
        Row: {
          comments: string | null
          created_at: string
          date_added: string | null
          id: number
          parent_goal_id: number | null
          parent_note_id: number | null
          parent_objective_id: number | null
          parent_task_id: number | null
          pillar: string | null
          read_at: string | null
          title: string | null
          updated_at: string
          url: string
          user_id: string
          website: string | null
        }
        Insert: {
          comments?: string | null
          created_at?: string
          date_added?: string | null
          id?: number
          parent_goal_id?: number | null
          parent_note_id?: number | null
          parent_objective_id?: number | null
          parent_task_id?: number | null
          pillar?: string | null
          read_at?: string | null
          title?: string | null
          updated_at?: string
          url: string
          user_id: string
          website?: string | null
        }
        Update: {
          comments?: string | null
          created_at?: string
          date_added?: string | null
          id?: number
          parent_goal_id?: number | null
          parent_note_id?: number | null
          parent_objective_id?: number | null
          parent_task_id?: number | null
          pillar?: string | null
          read_at?: string | null
          title?: string | null
          updated_at?: string
          url?: string
          user_id?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "links_parent_goal_id_fkey"
            columns: ["parent_goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "links_parent_note_id_fkey"
            columns: ["parent_note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "links_parent_objective_id_fkey"
            columns: ["parent_objective_id"]
            isOneToOne: false
            referencedRelation: "objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "links_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          content: string | null
          created_at: string
          drafts_uuid: string | null
          id: number
          parent_goal_id: number | null
          parent_objective_id: number | null
          parent_task_id: number | null
          pillar: string | null
          tags: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          drafts_uuid?: string | null
          id?: number
          parent_goal_id?: number | null
          parent_objective_id?: number | null
          parent_task_id?: number | null
          pillar?: string | null
          tags?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          drafts_uuid?: string | null
          id?: number
          parent_goal_id?: number | null
          parent_objective_id?: number | null
          parent_task_id?: number | null
          pillar?: string | null
          tags?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_parent_goal_id_fkey"
            columns: ["parent_goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_parent_objective_id_fkey"
            columns: ["parent_objective_id"]
            isOneToOne: false
            referencedRelation: "objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      objectives: {
        Row: {
          comments: string | null
          created_at: string
          current_value: number | null
          deadline: string | null
          goal_id: number | null
          id: number
          metric_unit: string | null
          pillar: string | null
          target_value: number | null
          title: string
          updated_at: string
          user_id: string
          archived_at: string | null
        }
        Insert: {
          comments?: string | null
          created_at?: string
          current_value?: number | null
          deadline?: string | null
          goal_id?: number | null
          id?: number
          metric_unit?: string | null
          pillar?: string | null
          target_value?: number | null
          title: string
          updated_at?: string
          user_id: string
          archived_at?: string | null
        }
        Update: {
          comments?: string | null
          created_at?: string
          current_value?: number | null
          deadline?: string | null
          goal_id?: number | null
          id?: number
          metric_unit?: string | null
          pillar?: string | null
          target_value?: number | null
          title?: string
          updated_at?: string
          user_id?: string
          archived_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "objectives_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          comments: string | null
          client_id: number | null
          created_at: string
          description: string | null
          drive_folder_id: string | null
          end_date: string | null
          id: number
          name: string
          notes: string | null
          pillar: string
          project_type: string | null
          start_date: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          comments?: string | null
          client_id?: number | null
          created_at?: string
          description?: string | null
          drive_folder_id?: string | null
          end_date?: string | null
          id?: number
          name: string
          notes?: string | null
          pillar: string
          project_type?: string | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          comments?: string | null
          client_id?: number | null
          created_at?: string
          description?: string | null
          drive_folder_id?: string | null
          end_date?: string | null
          id?: number
          name?: string
          notes?: string | null
          pillar?: string
          project_type?: string | null
          start_date?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      reading: {
        Row: {
          comments: string | null
          author: string | null
          book_title: string
          created_at: string
          id: number
          progress_pct: number | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          comments?: string | null
          author?: string | null
          book_title: string
          created_at?: string
          id?: number
          progress_pct?: number | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          comments?: string | null
          author?: string | null
          book_title?: string
          created_at?: string
          id?: number
          progress_pct?: number | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      target_companies: {
        Row: {
          comments: string | null
          company_name: string
          created_at: string
          id: number
          industry: string | null
          notes: string | null
          priority: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        Insert: {
          comments?: string | null
          company_name: string
          created_at?: string
          id?: number
          industry?: string | null
          notes?: string | null
          priority?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          comments?: string | null
          company_name?: string
          created_at?: string
          id?: number
          industry?: string | null
          notes?: string | null
          priority?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          comments: string | null
          area: string | null
          client_id: number | null
          created_at: string
          due_date: string | null
          id: number
          name: string
          objective_id: number | null
          pillar: string | null
          priority: string | null
          project_id: number | null
          status: string | null
          updated_at: string
          user_id: string
          archived_at: string | null
        }
        Insert: {
          comments?: string | null
          area?: string | null
          client_id?: number | null
          created_at?: string
          due_date?: string | null
          id?: number
          name: string
          objective_id?: number | null
          pillar?: string | null
          priority?: string | null
          project_id?: number | null
          status?: string | null
          updated_at?: string
          user_id: string
          archived_at?: string | null
        }
        Update: {
          comments?: string | null
          area?: string | null
          client_id?: number | null
          created_at?: string
          due_date?: string | null
          id?: number
          name?: string
          objective_id?: number | null
          pillar?: string | null
          priority?: string | null
          project_id?: number | null
          status?: string | null
          updated_at?: string
          user_id?: string
          archived_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "crm"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_dashboard_config: {
        Row: {
          config: Json
          dashboard: string
          id: number
          updated_at: string
          user_id: string
        }
        Insert: {
          config?: Json
          dashboard: string
          id?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: Json
          dashboard?: string
          id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_pages: {
        Row: {
          config: Json
          created_at: string
          data_type: string | null
          icon: string | null
          id: number
          pillar: string
          slug: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          config?: Json
          created_at?: string
          data_type?: string | null
          icon?: string | null
          id?: number
          pillar: string
          slug: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: Json
          created_at?: string
          data_type?: string | null
          icon?: string | null
          id?: number
          pillar?: string
          slug?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      crm_relationships_both: {
        Row: {
          person_id: number | null
          related_id: number | null
          rel_type: string | null
          relationship_id: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
