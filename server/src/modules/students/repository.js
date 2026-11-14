import { supabaseAdmin } from "../../config/supabase.js";

/**
 * Transforms a raw DB row to camelCase student object.
 */
export function mapStudentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    rollNumber: row.roll_number,
    classSection: row.class_section,
    monthlyFee: Number(row.monthly_fee),
    guardianName: row.guardian_name || "",
    guardianContact: row.guardian_contact,
    isActive: row.is_active ?? true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const studentsRepository = {
  list: async ({ search, classSection, page = 1, limit = 100 } = {}) => {
    let query = supabaseAdmin
      .from("students")
      .select("*", { count: "exact" })
      .order("roll_number", { ascending: true });

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      query = query.or(
        `full_name.ilike.${term},roll_number.ilike.${term},guardian_contact.ilike.${term}`,
      );
    }

    if (classSection && classSection.trim() && classSection !== "all") {
      query = query.eq("class_section", classSection.trim());
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) throw error;

    return {
      students: (data || []).map(mapStudentRow),
      total: count || 0,
      page: Number(page),
      limit: Number(limit),
    };
  },

  findById: async (id) => {
    const { data, error } = await supabaseAdmin
      .from("students")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return mapStudentRow(data);
  },

  findByRollNumber: async (rollNumber, excludeId = null) => {
    let query = supabaseAdmin.from("students").select("*").eq("roll_number", rollNumber.trim());

    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return mapStudentRow(data);
  },

  create: async (student) => {
    const insertPayload = {
      full_name: student.fullName.trim(),
      roll_number: student.rollNumber.trim(),
      class_section: student.classSection.trim(),
      monthly_fee: student.monthlyFee,
      guardian_name: student.guardianName?.trim() || null,
      guardian_contact: student.guardianContact.trim(),
      is_active: student.isActive ?? true,
    };

    if (student.id) {
      insertPayload.id = student.id;
    }

    const { data, error } = await supabaseAdmin
      .from("students")
      .insert(insertPayload)
      .select()
      .single();

    if (error) throw error;
    return mapStudentRow(data);
  },

  update: async (id, student) => {
    const updatePayload = {
      full_name: student.fullName.trim(),
      roll_number: student.rollNumber.trim(),
      class_section: student.classSection.trim(),
      monthly_fee: student.monthlyFee,
      guardian_name: student.guardianName?.trim() || null,
      guardian_contact: student.guardianContact.trim(),
    };

    if (student.isActive !== undefined) {
      updatePayload.is_active = student.isActive;
    }

    const { data, error } = await supabaseAdmin
      .from("students")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return mapStudentRow(data);
  },

  hasVouchers: async (studentId) => {
    const { count, error } = await supabaseAdmin
      .from("vouchers")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId);

    if (error) throw error;
    return (count || 0) > 0;
  },

  deactivate: async (id) => {
    const { data, error } = await supabaseAdmin
      .from("students")
      .update({ is_active: false })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return mapStudentRow(data);
  },

  delete: async (id) => {
    const { error } = await supabaseAdmin.from("students").delete().eq("id", id);

    if (error) throw error;
    return true;
  },

  getFeeHistory: async (studentId) => {
    const { data, error } = await supabaseAdmin
      .from("vouchers")
      .select("*")
      .eq("student_id", studentId)
      .order("year", { ascending: false })
      .order("month", { ascending: false });

    if (error) throw error;
    return data || [];
  },
};
