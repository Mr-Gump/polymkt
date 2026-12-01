import { NextRequest, NextResponse } from "next/server";
import { getPath, resetPath, togglePathTask, updatePathMeta } from "@/lib/store/path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(getPath());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "路径加载失败", tasks: [] },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === "reset") {
      return NextResponse.json(resetPath());
    }
    if (body.action === "toggle") {
      return NextResponse.json(togglePathTask(String(body.id), body.done));
    }
    if (body.action === "meta") {
      return NextResponse.json(
        updatePathMeta({
          domain: body.domain,
          hypothesis: body.hypothesis,
          budgetB: body.budgetB !== undefined ? Number(body.budgetB) : undefined,
          startedAt: body.startedAt,
        }),
      );
    }
    return NextResponse.json({ error: "未知操作" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "路径更新失败" },
      { status: 400 },
    );
  }
}
