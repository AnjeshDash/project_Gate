import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { getTests, createTest } from "@/lib/db/tests";
import { TestSchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const filter = {
    subjectId: searchParams.get("subjectId") ?? undefined,
    topicId: searchParams.get("topicId") ?? undefined,
    published: isAdmin ? undefined : true,
  };
  const tests = await getTests(filter);
  return NextResponse.json(tests);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const data = TestSchema.parse(body);
  const test = await createTest(data);
  return NextResponse.json(test, { status: 201 });
}
