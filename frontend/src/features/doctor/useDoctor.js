import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { doctorService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';

export function useDoctorMe() {
  return useQuery({ queryKey: qk.doctorMe, queryFn: doctorService.me });
}
export function useDoctorAppointments() {
  return useQuery({ queryKey: qk.doctorAppointments, queryFn: doctorService.appointments });
}
/** Change an appointment's status and refresh everything that depends on it. */
export function useApptStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => doctorService.setAppointmentStatus(id, status),
    onSuccess: () => qc.invalidateQueries(),
  });
}
