import { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function ReportIndex() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/report/photo');
  }, []);
  return null;
}
