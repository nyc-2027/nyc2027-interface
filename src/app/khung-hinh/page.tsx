import type { Metadata } from 'next';
import AvatarFrame from '@/components/avatar-frame';

export const metadata: Metadata = {
  title: 'Ghép khung avatar · NYC 2027',
  description: 'Tạo avatar NYC 2027: tải ảnh lên, cắt, kéo căn vị trí và tải ảnh ghép khung chính thức về thiết bị.',
  alternates: { canonical: '/khung-hinh' },
};

export default function AvatarFramePage() { return <AvatarFrame/>; }
