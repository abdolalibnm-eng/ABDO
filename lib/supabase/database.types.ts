
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "addresses": {
                  Row: {
                    "building": string,"city": string,"created_at": string,"delivery_notes": string,"id": string,"is_default": boolean,"label": string,"landmark": string,"neighborhood": string,"street": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "building"?: string,"city": string,"created_at"?: string,"delivery_notes"?: string,"id"?: string,"is_default"?: boolean,"label"?: string,"landmark"?: string,"neighborhood"?: string,"street": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "building"?: string,"city"?: string,"created_at"?: string,"delivery_notes"?: string,"id"?: string,"is_default"?: boolean,"label"?: string,"landmark"?: string,"neighborhood"?: string,"street"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cart_items": {
                  Row: {
                    "created_at": string,"product_id": string,"quantity": number,"size": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"product_id": string,"quantity": number,"size": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"product_id"?: string,"quantity"?: number,"size"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cart_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"discount_codes": {
                  Row: {
                    "code": string,"created_at": string,"is_active": boolean,"min_order": number | null,"type": string,"usage_count": number,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"is_active"?: boolean,"min_order"?: number | null,"type": string,"usage_count"?: number,"value": number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"is_active"?: boolean,"min_order"?: number | null,"type"?: string,"usage_count"?: number,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"order_items": {
                  Row: {
                    "created_at": string,"id": number,"image_url": string,"order_id": string,"product_id": string | null,"product_name": NonNullable<Json>,"product_slug": string,"quantity": number,"size": string,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"image_url"?: string,"order_id": string,"product_id"?: string | null,"product_name": NonNullable<Json>,"product_slug": string,"quantity": number,"size": string,"unit_price": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"image_url"?: string,"order_id"?: string,"product_id"?: string | null,"product_name"?: NonNullable<Json>,"product_slug"?: string,"quantity"?: number,"size"?: string,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "access_token": string,"address": string,"city": string,"created_at": string,"customer_email": string,"customer_name": string,"customer_phone": string,"delivery_fee": number,"discount": number,"discount_code": string | null,"id": string,"locale": string,"notes": string,"payment_method": string,"status": string,"subtotal": number,"total": number,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "access_token"?: string,"address": string,"city": string,"created_at"?: string,"customer_email"?: string,"customer_name": string,"customer_phone": string,"delivery_fee"?: number,"discount"?: number,"discount_code"?: string | null,"id": string,"locale"?: string,"notes"?: string,"payment_method"?: string,"status"?: string,"subtotal": number,"total": number,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "access_token"?: string,"address"?: string,"city"?: string,"created_at"?: string,"customer_email"?: string,"customer_name"?: string,"customer_phone"?: string,"delivery_fee"?: number,"discount"?: number,"discount_code"?: string | null,"id"?: string,"locale"?: string,"notes"?: string,"payment_method"?: string,"status"?: string,"subtotal"?: number,"total"?: number,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "created_at": string,"id": string,"position": number,"product_id": string,"storage_path": string | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"position"?: number,"product_id": string,"storage_path"?: string | null,"url": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"position"?: number,"product_id"?: string,"storage_path"?: string | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_price_history": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"id": number,"new_compare_at_price": number | null,"new_price": number,"old_compare_at_price": number | null,"old_price": number,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"new_compare_at_price"?: number | null,"new_price": number,"old_compare_at_price"?: number | null,"old_price": number,"product_id": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"new_compare_at_price"?: number | null,"new_price"?: number,"old_compare_at_price"?: number | null,"old_price"?: number,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_price_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_price_history_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "care": NonNullable<Json>,"category": string,"compare_at_price": number | null,"created_at": string,"description": NonNullable<Json>,"fabric": NonNullable<Json>,"fit": NonNullable<Json>,"id": string,"is_active": boolean,"is_featured": boolean,"name": NonNullable<Json>,"price": number,"slug": string,"stock_l": number,"stock_m": number,"stock_s": number,"stock_xl": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "care": NonNullable<Json>,"category": string,"compare_at_price"?: number | null,"created_at"?: string,"description": NonNullable<Json>,"fabric": NonNullable<Json>,"fit": NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"name": NonNullable<Json>,"price": number,"slug": string,"stock_l"?: number,"stock_m"?: number,"stock_s"?: number,"stock_xl"?: number,"updated_at"?: string
                  }
                  Update: {
                    "care"?: NonNullable<Json>,"category"?: string,"compare_at_price"?: number | null,"created_at"?: string,"description"?: NonNullable<Json>,"fabric"?: NonNullable<Json>,"fit"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"name"?: NonNullable<Json>,"price"?: number,"slug"?: string,"stock_l"?: number,"stock_m"?: number,"stock_s"?: number,"stock_xl"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"phone": string,"role": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id": string,"phone"?: string,"role"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"phone"?: string,"role"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"store_settings": {
                  Row: {
                    "announcement": NonNullable<Json>,"catalog_version": string,"delivery_fee": number,"free_delivery_threshold": number | null,"id": number,"updated_at": string,"whatsapp_number": string
                  }
                  ComputedFields: never
                  Insert: {
                    "announcement"?: NonNullable<Json>,"catalog_version"?: string,"delivery_fee"?: number,"free_delivery_threshold"?: number | null,"id"?: number,"updated_at"?: string,"whatsapp_number"?: string
                  }
                  Update: {
                    "announcement"?: NonNullable<Json>,"catalog_version"?: string,"delivery_fee"?: number,"free_delivery_threshold"?: number | null,"id"?: number,"updated_at"?: string,"whatsapp_number"?: string
                  }
                  Relationships: [
                    
                  ]
                },"wishlist_items": {
                  Row: {
                    "created_at": string,"product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"product_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wishlist_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wishlist_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_restock_order":
{ Args: { "p_order_id": string }; Returns: undefined
                           },
"admin_bulk_products":
{ Args: { "p_action": string,"p_ids": (string)[],"p_quantity"?: number }; Returns: number
                           },
"admin_bulk_set_prices":
{ Args: { "p_changes": Json }; Returns: number
                           },
"admin_delete_products":
{ Args: { "p_ids": (string)[] }; Returns: (string)[]
                           },
"admin_list_customers":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"email": string,"full_name": string,"id": string,"last_order_at": string,"order_count": number,"phone": string,"role": string,"total_spent": number
            }[]
                           },
"admin_save_product":
{ Args: { "p_images": Json,"p_product": Json }; Returns: string
                           },
"admin_update_order_status":
{ Args: { "p_order_id": string,"p_status": string }; Returns: {
              "access_token": string,
"address": string,
"city": string,
"created_at": string,
"customer_email": string,
"customer_name": string,
"customer_phone": string,
"delivery_fee": number,
"discount": number,
"discount_code": string | null,
"id": string,
"locale": string,
"notes": string,
"payment_method": string,
"status": string,
"subtotal": number,
"total": number,
"updated_at": string,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_my_order":
{ Args: { "p_order_id": string }; Returns: {
              "access_token": string,
"address": string,
"city": string,
"created_at": string,
"customer_email": string,
"customer_name": string,
"customer_phone": string,
"delivery_fee": number,
"discount": number,
"discount_code": string | null,
"id": string,
"locale": string,
"notes": string,
"payment_method": string,
"status": string,
"subtotal": number,
"total": number,
"updated_at": string,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"claim_guest_orders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"get_guest_order":
{ Args: { "p_order_id": string,"p_token": string }; Returns: Json
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"lookup_discount":
{ Args: { "p_code": string }; Returns: {
              "code": string,"is_active": boolean,"min_order": number,"type": string,"value": number
            }[]
                           },
"place_order":
{ Args: { "p_customer": Json,"p_discount_code"?: string,"p_items": Json,"p_locale"?: string }; Returns: Json
                           },
"set_default_address":
{ Args: { "p_address_id": string }; Returns: undefined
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
  "public": {
          Enums: {
            
          }
        }
} as const
