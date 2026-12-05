import { useQuery } from '@tanstack/react-query';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
/** Name lookups for doctors/facilities shown in patient lists (cached by TanStack Query). */
export function usePatientLookups() {
  const facilities = useQuery({ queryKey: qk.facilities({ all: true }), queryFn: () => discoveryService.facilities({}) });
  const doctors = useQuery({ queryKey: qk.doctors({ all: true }), queryFn: () => discoveryService.doctors({}) });
  return {
    facility: (id) => facilities.data?.find((f) => f.id === id),
    doctor: (id) => doctors.data?.find((d) => d.id === id),
  };
}
