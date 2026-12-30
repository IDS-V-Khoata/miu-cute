import AppLayout from "@/components/layout/AppLayout/AppLayout";

export default function ShellLayout({
  titlePage,
  children,
}: {
  children: React.ReactNode;
  titlePage?: string;
}) {
  return <AppLayout titlePage={titlePage}>{children}</AppLayout>;
}
