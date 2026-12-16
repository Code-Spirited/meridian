import { useQuery } from '@tanstack/react-query';
import { API_PREFIX, type CertificateInfo } from '@meridian/shared';
import { api } from '../../lib/api';
import { useMe } from '../auth/auth.api';

export function useMyCertificates() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: ['me', 'certificates'],
    queryFn: async () =>
      (await api.get<{ certificates: CertificateInfo[] }>('/me/certificates')).certificates,
    enabled: Boolean(user),
  });
}

export function useCertificate(code: string) {
  return useQuery({
    queryKey: ['certificate', code],
    queryFn: async () =>
      (await api.get<{ certificate: CertificateInfo }>(`/certificates/${encodeURIComponent(code)}`))
        .certificate,
    retry: false,
  });
}

/** A plain link: the API answers with the file and the browser saves it. */
export const certificatePdfUrl = (code: string) =>
  `${API_PREFIX}/certificates/${encodeURIComponent(code)}/pdf`;

/** The public address to share (the page anyone can open to check the certificate). */
export const certificateShareUrl = (code: string) =>
  `${window.location.origin}/certificates/${encodeURIComponent(code)}`;
