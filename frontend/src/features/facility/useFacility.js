import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { facilityService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';

/** The manager's facilities + the one currently selected in the page. */
export function useManagedFacility() {
  const list = useQuery({ queryKey: qk.facilityList, queryFn: facilityService.facilities });
  const [id, setId] = useState(null);
  useEffect(() => { if (!id && list.data?.length) setId(list.data[0].id); }, [list.data, id]);
  return { list, id, setId, facility: list.data?.find((f) => f.id === id) };
}
