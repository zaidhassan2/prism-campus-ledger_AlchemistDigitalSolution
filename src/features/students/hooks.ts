import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api/query-keys";
import { studentsApi } from "./api";

export const useStudents = () => useQuery({ queryKey: qk.students, queryFn: studentsApi.list });
export const useStudent = (id: string) =>
  useQuery({ queryKey: [...qk.students, id], queryFn: () => studentsApi.get(id) });
export function useSaveStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: studentsApi.save,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.students });
      qc.invalidateQueries({ queryKey: qk.vouchers });
    },
  });
}
