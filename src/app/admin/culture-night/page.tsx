import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-auth';
import CultureNightAdmin from '@/components/culture-night-admin';
export const metadata={title:'Quản lý Costume Challenge · NYC 2027',robots:{index:false,follow:false}};
export default async function CultureNightAdminPage(){if(!await currentAdmin())redirect('/admin/login');return <CultureNightAdmin/>;}
