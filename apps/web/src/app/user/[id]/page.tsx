import { Suspense } from "react";
import { notFound } from "next/navigation";
import { UserRecord } from "@/components/user-record";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `User ${id}` };
}

export default function UserRecordPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading record…</p>}>
      <UserRecordContent params={params} />
    </Suspense>
  );
}

async function UserRecordContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <UserRecord id={Number(id)} />;
}
