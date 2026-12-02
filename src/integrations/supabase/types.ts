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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      accounting_exports: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_exports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_exports_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_exports_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_exports_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          company_id: string | null
          created_at: string
          deal_id: string | null
          done: boolean
          due_at: string | null
          id: string
          kind: string
          notes: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          deal_id?: string | null
          done?: boolean
          due_at?: string | null
          id?: string
          kind?: string
          notes: string
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          deal_id?: string | null
          done?: boolean
          due_at?: string | null
          id?: string
          kind?: string
          notes?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          changes: Json | null
          created_at: string
          id: string
          record_id: string | null
          table_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          changes?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          changes?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bank_connections: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_connections_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_connections_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_connections_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_connections_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_guarantees: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_guarantees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_guarantees_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_guarantees_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_guarantees_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_lines: {
        Row: {
          amount: number
          booked_at: string
          created_at: string
          description: string
          id: string
          matched_invoice_id: string | null
          payment_id: string | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          booked_at: string
          created_at?: string
          description: string
          id?: string
          matched_invoice_id?: string | null
          payment_id?: string | null
          reference?: string | null
        }
        Update: {
          amount?: number
          booked_at?: string
          created_at?: string
          description?: string
          id?: string
          matched_invoice_id?: string | null
          payment_id?: string | null
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_lines_matched_invoice_id_fkey"
            columns: ["matched_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_lines_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      buyer_accounts: {
        Row: {
          company_id: string | null
          company_name: string
          contact_name: string
          created_at: string
          delivery_address: string
          id: string
          user_id: string
          vat_id: string
          verification_note: string | null
          verification_status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          company_name: string
          contact_name: string
          created_at?: string
          delivery_address?: string
          id?: string
          user_id: string
          vat_id: string
          verification_note?: string | null
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          company_id?: string | null
          company_name?: string
          contact_name?: string
          created_at?: string
          delivery_address?: string
          id?: string
          user_id?: string
          vat_id?: string
          verification_note?: string | null
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buyer_accounts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          company_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          issued_at: string | null
          kind: string
          name: string
          reference: string | null
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          issued_at?: string | null
          kind: string
          name: string
          reference?: string | null
          storage_path?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          issued_at?: string | null
          kind?: string
          name?: string
          reference?: string | null
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          city: string | null
          country: string
          created_at: string
          credit_insurer: string | null
          credit_limit: number
          credit_status: string
          id: string
          kind: Database["public"]["Enums"]["company_kind"]
          name: string
          owner_id: string | null
          payment_terms_days: number
          trade_credit_limit: number
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string
          created_at?: string
          credit_insurer?: string | null
          credit_limit?: number
          credit_status?: string
          id?: string
          kind?: Database["public"]["Enums"]["company_kind"]
          name: string
          owner_id?: string | null
          payment_terms_days?: number
          trade_credit_limit?: number
          vat_number?: string | null
        }
        Update: {
          city?: string | null
          country?: string
          created_at?: string
          credit_insurer?: string | null
          credit_limit?: number
          credit_status?: string
          id?: string
          kind?: Database["public"]["Enums"]["company_kind"]
          name?: string
          owner_id?: string | null
          payment_terms_days?: number
          trade_credit_limit?: number
          vat_number?: string | null
        }
        Relationships: []
      }
      compliance_items: {
        Row: {
          id: string
          item: string
          note: string | null
          required: boolean
          shipment_id: string
          status: string
          storage_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item: string
          note?: string | null
          required?: boolean
          shipment_id: string
          status?: string
          storage_path?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          item?: string
          note?: string | null
          required?: boolean
          shipment_id?: string
          status?: string
          storage_path?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_items_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_overrides: {
        Row: {
          created_at: string
          id: string
          missing_items: string[]
          reason: string
          shipment_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          missing_items?: string[]
          reason: string
          shipment_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          missing_items?: string[]
          reason?: string
          shipment_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_overrides_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: string
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          position: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          position?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          position?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      container_requests: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          currency: string
          delivery_address: string
          id: string
          incoterm: string
          lines: NonNullable<Json>
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          signed_name: string
          status: string
          user_id: string
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          currency?: string
          delivery_address?: string
          id?: string
          incoterm: string
          lines: NonNullable<Json>
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          signed_name: string
          status?: string
          user_id: string
          volume_m3: number
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          currency?: string
          delivery_address?: string
          id?: string
          incoterm?: string
          lines?: NonNullable<Json>
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          signed_name?: string
          status?: string
          user_id?: string
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "container_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "container_requests_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "container_requests_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      correspondence: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "correspondence_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correspondence_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correspondence_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correspondence_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      customs_cases: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customs_cases_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customs_cases_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customs_cases_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: true
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customs_cases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          company_id: string
          contact_id: string | null
          created_at: string
          expected_close: string | null
          id: string
          notes: string | null
          owner_id: string | null
          position: number
          probability: number
          source: string
          species: string | null
          stage: Database["public"]["Enums"]["deal_stage"]
          title: string
          value: number
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contact_id?: string | null
          created_at?: string
          expected_close?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          position?: number
          probability?: number
          source?: string
          species?: string | null
          stage?: Database["public"]["Enums"]["deal_stage"]
          title: string
          value?: number
          volume_m3?: number
        }
        Update: {
          company_id?: string
          contact_id?: string | null
          created_at?: string
          expected_close?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          position?: number
          probability?: number
          source?: string
          species?: string | null
          stage?: Database["public"]["Enums"]["deal_stage"]
          title?: string
          value?: number
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "deals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      due_diligence: {
        Row: {
          id: string
          information: string
          lot_id: string
          risk_assessment: string
          risk_level: string
          risk_mitigation: string
          status: string
          storage_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          information?: string
          lot_id: string
          risk_assessment?: string
          risk_level?: string
          risk_mitigation?: string
          status?: string
          storage_path?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          information?: string
          lot_id?: string
          risk_assessment?: string
          risk_level?: string
          risk_mitigation?: string
          status?: string
          storage_path?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "due_diligence_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: true
            referencedRelation: "inventory_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      eudr_dossiers: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eudr_dossiers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eudr_dossiers_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eudr_dossiers_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: true
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eudr_dossiers_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      insurance_policies: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insurance_policies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_policies_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_policies_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_policies_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_connections: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_connections_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_connections_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_connections_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_connections_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_jobs: {
        Row: {
          amount: number
          company_id: string | null
          connection_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          connection_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          connection_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_jobs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_jobs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_lots: {
        Row: {
          allocated_m3: number
          created_at: string
          id: string
          length_mm: number | null
          lot_code: string
          moisture_pct: number | null
          pieces: number
          product_id: string
          qc_status: string
          received_at: string
          shipment_id: string | null
          status: string
          thickness_mm: number | null
          unit_cost: number
          volume_m3: number
          weight_kg: number
          width_mm: number | null
          yard: string
          yard_location: string
        }
        ComputedFields: never
        Insert: {
          allocated_m3?: number
          created_at?: string
          id?: string
          length_mm?: number | null
          lot_code: string
          moisture_pct?: number | null
          pieces?: number
          product_id: string
          qc_status?: string
          received_at?: string
          shipment_id?: string | null
          status?: string
          thickness_mm?: number | null
          unit_cost?: number
          volume_m3?: number
          weight_kg?: number
          width_mm?: number | null
          yard?: string
          yard_location: string
        }
        Update: {
          allocated_m3?: number
          created_at?: string
          id?: string
          length_mm?: number | null
          lot_code?: string
          moisture_pct?: number | null
          pieces?: number
          product_id?: string
          qc_status?: string
          received_at?: string
          shipment_id?: string | null
          status?: string
          thickness_mm?: number | null
          unit_cost?: number
          volume_m3?: number
          weight_kg?: number
          width_mm?: number | null
          yard?: string
          yard_location?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_lots_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_lots_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          collection_status: string
          company_id: string
          created_at: string
          currency: string
          document_type: string
          due_date: string | null
          export_format: string
          export_status: string
          id: string
          issued_at: string
          number: string
          reference_invoice_id: string | null
          reminder_count: number
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          vat: number
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          collection_status?: string
          company_id: string
          created_at?: string
          currency?: string
          document_type?: string
          due_date?: string | null
          export_format?: string
          export_status?: string
          id?: string
          issued_at?: string
          number: string
          reference_invoice_id?: string | null
          reminder_count?: number
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          vat?: number
          vat_rate?: number
        }
        Update: {
          amount?: number
          collection_status?: string
          company_id?: string
          created_at?: string
          currency?: string
          document_type?: string
          due_date?: string | null
          export_format?: string
          export_status?: string
          id?: string
          issued_at?: string
          number?: string
          reference_invoice_id?: string | null
          reminder_count?: number
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          vat?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_reference_invoice_id_fkey"
            columns: ["reference_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      letters_of_credit: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "letters_of_credit_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letters_of_credit_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letters_of_credit_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letters_of_credit_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lot_allocations: {
        Row: {
          created_at: string
          id: string
          lot_id: string
          sales_order_line_id: string
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lot_id: string
          sales_order_line_id: string
          volume_m3: number
        }
        Update: {
          created_at?: string
          id?: string
          lot_id?: string
          sales_order_line_id?: string
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "lot_allocations_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "inventory_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lot_allocations_sales_order_line_id_fkey"
            columns: ["sales_order_line_id"]
            isOneToOne: false
            referencedRelation: "sales_order_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          method: string
          paid_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          invoice_id: string
          method?: string
          paid_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          method?: string
          paid_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          description: string | null
          dimensions: string
          form: string
          grade: string
          id: string
          list_price: number
          origin: string
          sku: string
          species: string
          treatment: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          dimensions: string
          form?: string
          grade: string
          id?: string
          list_price?: number
          origin: string
          sku: string
          species: string
          treatment?: string
          unit?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          dimensions?: string
          form?: string
          grade?: string
          id?: string
          list_price?: number
          origin?: string
          sku?: string
          species?: string
          treatment?: string
          unit?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          job_title: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id: string
          job_title?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          job_title?: string | null
        }
        Relationships: []
      }
      purchase_order_lines: {
        Row: {
          created_at: string
          form: string
          grade: string
          id: string
          purchase_order_id: string
          sales_order_line_id: string | null
          species: string
          unit_price: number
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          form?: string
          grade?: string
          id?: string
          purchase_order_id: string
          sales_order_line_id?: string | null
          species: string
          unit_price?: number
          volume_m3?: number
        }
        Update: {
          created_at?: string
          form?: string
          grade?: string
          id?: string
          purchase_order_id?: string
          sales_order_line_id?: string | null
          species?: string
          unit_price?: number
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_lines_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_lines_sales_order_line_id_fkey"
            columns: ["sales_order_line_id"]
            isOneToOne: false
            referencedRelation: "sales_order_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          created_at: string
          currency: string
          expected_date: string | null
          id: string
          number: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          expected_date?: string | null
          id?: string
          number: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id: string
          total?: number
        }
        Update: {
          created_at?: string
          currency?: string
          expected_date?: string | null
          id?: string
          number?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_lines: {
        Row: {
          created_at: string
          currency: string
          form: string
          grade: string
          id: string
          position: number
          quote_id: string
          species: string
          unit_price: number
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          form?: string
          grade?: string
          id?: string
          position?: number
          quote_id: string
          species: string
          unit_price?: number
          volume_m3?: number
        }
        Update: {
          created_at?: string
          currency?: string
          form?: string
          grade?: string
          id?: string
          position?: number
          quote_id?: string
          species?: string
          unit_price?: number
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_lines_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_requests: {
        Row: {
          company: string
          country: string
          created_at: string
          deal_id: string | null
          destination_port: string | null
          email: string
          form: string | null
          grade: string | null
          id: string
          incoterm: string | null
          message: string | null
          name: string
          phone: string | null
          species: string
          volume: number
          volume_unit: string
        }
        ComputedFields: never
        Insert: {
          company: string
          country: string
          created_at?: string
          deal_id?: string | null
          destination_port?: string | null
          email: string
          form?: string | null
          grade?: string | null
          id?: string
          incoterm?: string | null
          message?: string | null
          name: string
          phone?: string | null
          species: string
          volume: number
          volume_unit?: string
        }
        Update: {
          company?: string
          country?: string
          created_at?: string
          deal_id?: string | null
          destination_port?: string | null
          email?: string
          form?: string | null
          grade?: string | null
          id?: string
          incoterm?: string | null
          message?: string | null
          name?: string
          phone?: string | null
          species?: string
          volume?: number
          volume_unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          accepted_at: string | null
          company_id: string
          created_at: string
          currency: string
          deal_id: string | null
          id: string
          incoterm: string
          notes: string | null
          number: string
          payment_terms_days: number
          sent_at: string | null
          share_token: string
          signed_date: string | null
          signed_name: string | null
          status: string
          total: number
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          company_id: string
          created_at?: string
          currency?: string
          deal_id?: string | null
          id?: string
          incoterm?: string
          notes?: string | null
          number: string
          payment_terms_days?: number
          sent_at?: string | null
          share_token?: string
          signed_date?: string | null
          signed_name?: string | null
          status?: string
          total?: number
          valid_until?: string | null
        }
        Update: {
          accepted_at?: string | null
          company_id?: string
          created_at?: string
          currency?: string
          deal_id?: string | null
          id?: string
          incoterm?: string
          notes?: string | null
          number?: string
          payment_terms_days?: number
          sent_at?: string | null
          share_token?: string
          signed_date?: string | null
          signed_name?: string | null
          status?: string
          total?: number
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_order_lines: {
        Row: {
          allocated_m3: number
          created_at: string
          currency: string
          form: string
          grade: string
          id: string
          needs_purchasing: boolean
          sales_order_id: string
          species: string
          unit_price: number
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          allocated_m3?: number
          created_at?: string
          currency?: string
          form?: string
          grade?: string
          id?: string
          needs_purchasing?: boolean
          sales_order_id: string
          species: string
          unit_price?: number
          volume_m3?: number
        }
        Update: {
          allocated_m3?: number
          created_at?: string
          currency?: string
          form?: string
          grade?: string
          id?: string
          needs_purchasing?: boolean
          sales_order_id?: string
          species?: string
          unit_price?: number
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_order_lines_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_orders: {
        Row: {
          company_id: string
          created_at: string
          currency: string
          delivery_address: string | null
          delivery_date: string | null
          id: string
          incoterm: string
          number: string
          quote_id: string | null
          status: string
          total: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          currency?: string
          delivery_address?: string | null
          delivery_date?: string | null
          id?: string
          incoterm?: string
          number: string
          quote_id?: string | null
          status?: string
          total?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          currency?: string
          delivery_address?: string | null
          delivery_date?: string | null
          id?: string
          incoterm?: string
          number?: string
          quote_id?: string | null
          status?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_container_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          note: string | null
          shipment_id: string
          status: string
          storage_path: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          name: string
          note?: string | null
          shipment_id: string
          status?: string
          storage_path?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          note?: string | null
          shipment_id?: string
          status?: string
          storage_path?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_container_documents_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_costs: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string | null
          fx_to_eur: number
          fx_to_gbp: number
          id: string
          kind: string
          shipment_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          fx_to_eur?: number
          fx_to_gbp?: number
          id?: string
          kind: string
          shipment_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          fx_to_eur?: number
          fx_to_gbp?: number
          id?: string
          kind?: string
          shipment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_costs_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          shipment_id: string
          storage_path: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          name: string
          shipment_id: string
          storage_path: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          shipment_id?: string
          storage_path?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipment_documents_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_events: {
        Row: {
          created_at: string
          id: string
          note: string | null
          shipment_id: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          shipment_id: string
          status: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          shipment_id?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipment_events_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          allocation_basis: string
          bill_of_lading: string | null
          container_capacity_m3: number
          container_no: string | null
          containers: number
          created_at: string
          customer_id: string | null
          delivery_address: string | null
          dest_lat: number | null
          dest_lng: number | null
          destination_port: string
          direction: string
          eta: string | null
          etd: string | null
          id: string
          origin_lat: number | null
          origin_lng: number | null
          origin_port: string
          progress: number
          purchase_order_id: string | null
          ready_override_reason: string | null
          ready_to_ship: boolean
          reference: string
          sales_order_id: string | null
          seal_no: string | null
          status: string
          usd_eur_rate: number
          vessel: string | null
        }
        ComputedFields: never
        Insert: {
          allocation_basis?: string
          bill_of_lading?: string | null
          container_capacity_m3?: number
          container_no?: string | null
          containers?: number
          created_at?: string
          customer_id?: string | null
          delivery_address?: string | null
          dest_lat?: number | null
          dest_lng?: number | null
          destination_port: string
          direction?: string
          eta?: string | null
          etd?: string | null
          id?: string
          origin_lat?: number | null
          origin_lng?: number | null
          origin_port: string
          progress?: number
          purchase_order_id?: string | null
          ready_override_reason?: string | null
          ready_to_ship?: boolean
          reference: string
          sales_order_id?: string | null
          seal_no?: string | null
          status?: string
          usd_eur_rate?: number
          vessel?: string | null
        }
        Update: {
          allocation_basis?: string
          bill_of_lading?: string | null
          container_capacity_m3?: number
          container_no?: string | null
          containers?: number
          created_at?: string
          customer_id?: string | null
          delivery_address?: string | null
          dest_lat?: number | null
          dest_lng?: number | null
          destination_port?: string
          direction?: string
          eta?: string | null
          etd?: string | null
          id?: string
          origin_lat?: number | null
          origin_lng?: number | null
          origin_port?: string
          progress?: number
          purchase_order_id?: string | null
          ready_override_reason?: string | null
          ready_to_ship?: boolean
          reference?: string
          sales_order_id?: string | null
          seal_no?: string | null
          status?: string
          usd_eur_rate?: number
          vessel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_bills: {
        Row: {
          amount: number
          created_at: string
          currency: string
          due_date: string | null
          id: string
          issued_at: string
          number: string
          purchase_order_id: string | null
          status: string
          supplier_id: string
          tax_treatment: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          issued_at?: string
          number: string
          purchase_order_id?: string | null
          status?: string
          supplier_id: string
          tax_treatment?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          issued_at?: string
          number?: string
          purchase_order_id?: string | null
          status?: string
          supplier_id?: string
          tax_treatment?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bills_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_claims: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          credit_note_id: string | null
          currency: string
          details: NonNullable<Json>
          id: string
          insurance_policy_id: string | null
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          credit_note_id?: string | null
          currency?: string
          details?: NonNullable<Json>
          id?: string
          insurance_policy_id?: string | null
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          credit_note_id?: string | null
          currency?: string
          details?: NonNullable<Json>
          id?: string
          insurance_policy_id?: string | null
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_claims_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_claims_credit_note_id_fkey"
            columns: ["credit_note_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_claims_insurance_policy_id_fkey"
            columns: ["insurance_policy_id"]
            isOneToOne: false
            referencedRelation: "insurance_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_claims_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_claims_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_claims_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_contracts: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          parent_contract_id: string | null
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          parent_contract_id?: string | null
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          parent_contract_id?: string | null
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_contracts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_contracts_parent_contract_id_fkey"
            columns: ["parent_contract_id"]
            isOneToOne: false
            referencedRelation: "trade_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_contracts_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_contracts_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_contracts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_drafts: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string
          currency: string
          details: NonNullable<Json>
          id: string
          reference: string
          sales_order_id: string | null
          shipment_id: string | null
          status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string
          currency?: string
          details?: NonNullable<Json>
          id?: string
          reference?: string
          sales_order_id?: string | null
          shipment_id?: string | null
          status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_drafts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_drafts_sales_order_id_fkey"
            columns: ["sales_order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_drafts_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_drafts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_buyer_quote: {
        Args: { _date: string; _name: string; _token: string }
        Returns: string
      }
      allocate_lot: {
        Args: { _line_id: string; _lot_id: string; _volume: number }
        Returns: undefined
      }
      buyer_availability: {
        Args: Record<PropertyKey, never>
        Returns: {
          product_id: string
          volume_m3: number
        }[]
      }
      buyer_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      buyer_credit_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          credit_limit: number
          exposure: number
          remaining: number
        }[]
      }
      confirm_container_request: { Args: { _id: string }; Returns: string }
      convert_quote_to_order: { Args: { _quote_id: string }; Returns: string }
      create_payment_schedule: {
        Args: { _order_id: string }
        Returns: undefined
      }
      customer_credit_exposure: {
        Args: {
          _company: string
          _exclude_order?: string
          _exclude_request?: string
        }
        Returns: number
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      list_partner_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      partner_status_update: {
        Args: { _id: string; _note: string; _status: string }
        Returns: undefined
      }
      share_container_document: {
        Args: { _document: string; _partner: string }
        Returns: string
      }
      verified_buyer: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role:
        | "admin"
        | "sales"
        | "logistics"
        | "yard"
        | "accounts"
        | "management"
        | "verified_customer"
        | "freight_forwarder"
        | "customs_broker"
      company_kind: "customer" | "supplier" | "both" | "haulier"
      deal_stage:
        | "lead"
        | "qualified"
        | "quote"
        | "negotiation"
        | "won"
        | "lost"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "sales",
        "logistics",
        "yard",
        "accounts",
        "management",
        "verified_customer",
        "freight_forwarder",
        "customs_broker",
      ],
      company_kind: ["customer", "supplier", "both", "haulier"],
      deal_stage: ["lead", "qualified", "quote", "negotiation", "won", "lost"],
    },
  },
} as const
