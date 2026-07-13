import { TabBar } from "@/components/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-full max-w-lg pb-24">
      {children}
      <TabBar />
    </div>
  );
}
