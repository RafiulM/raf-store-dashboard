import { AppSidebar } from "@/components/app-sidebar";
import { requireSession } from "@/lib/session";

export const runtime = "nodejs";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireSession();
  return (
    <div className="min-h-screen bg-background">
      <AppSidebar name={user.name} email={user.email} />
      <div className="lg:pl-64">
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
