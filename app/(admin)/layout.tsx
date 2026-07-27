import { requireAdmin } from "@/lib/auth";
import { AdminHeader } from "@/components/admin-header";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <><AdminHeader />{children}</>;
}

