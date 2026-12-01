import { NextRequest, NextResponse } from "next/server";
import { addFollow, listFollows, removeFollow, updateFollow } from "@/lib/store/copy";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ follows: listFollows() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === "remove") {
      removeFollow(String(body.id));
      return NextResponse.json({ follows: listFollows() });
    }
    if (body.action === "update") {
      const follow = updateFollow(String(body.id), {
        enabled: body.enabled,
        scale: body.scale,
        label: body.label,
      });
      return NextResponse.json({ follow });
    }
    const follow = addFollow({
      address: String(body.address ?? ""),
      label: body.label ? String(body.label) : undefined,
      scale: body.scale !== undefined ? Number(body.scale) : undefined,
    });
    return NextResponse.json({ follow });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Follow failed" },
      { status: 400 },
    );
  }
}
