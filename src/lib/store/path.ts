import { readJson, writeJson } from "./db";

export type PathWeekId = "w1" | "w2" | "w3" | "w5" | "later";

export type PathTask = {
  id: string;
  week: PathWeekId;
  title: string;
  acceptance: string;
  done: boolean;
};

type PathState = {
  startedAt?: string;
  domain?: string;
  hypothesis?: string;
  budgetB?: number;
  tasks: PathTask[];
};

const FILE = "path.json";

export const DEFAULT_TASKS: PathTask[] = [
  {
    id: "w1-rules",
    week: "w1",
    title: "挑 10 个市场，逐条解释结算规则与最大亏损",
    acceptance: "能说明页面价与成交价差异、费用与争议处理",
    done: false,
  },
  {
    id: "w1-price",
    week: "w1",
    title: "用手算重建一笔交易的费用、退出成本与净收益",
    acceptance: "独立核算一笔完整例子，不依赖页面中点价",
    done: false,
  },
  {
    id: "w2-domain",
    week: "w2",
    title: "选定一个细分领域，采集 20–50 个市场",
    acceptance: "时间戳、规则版本、盘口深度与费用齐全；无私钥依赖",
    done: false,
  },
  {
    id: "w2-log",
    week: "w2",
    title: "每天写概率区间与依据，记录全部信号及未成交",
    acceptance: "信号账本可逐笔打开，包含未成交原因",
    done: false,
  },
  {
    id: "w3-freeze",
    week: "w3",
    title: "冻结一条研究规则（阈值/规模/退出），开始纸上执行",
    acceptance: "调参已停止；延迟后报价模拟可核对",
    done: false,
  },
  {
    id: "w3-compare",
    week: "w3",
    title: "与不交易、原始价格预测、简单同类规则比较",
    acceptance: "无未来信息泄露；利润不由单一事件贡献",
    done: false,
  },
  {
    id: "w5-small",
    week: "w5",
    title: "仅在资格与验收通过后，用可全损预算做小额试验",
    acceptance: "真实成交与模拟差异可解释；费用与资金占用完整",
    done: false,
  },
  {
    id: "later-expand",
    week: "later",
    title: "先扩样本与跨时期验证，再选做市/组合/跟单中的一条进阶",
    acceptance: "成本变坏后仍能承受；相关性与故障不再是未知量",
    done: false,
  },
];

function load(): PathState {
  const state = readJson<PathState>(FILE, { tasks: DEFAULT_TASKS });
  if (!state.tasks?.length) state.tasks = DEFAULT_TASKS;
  return state;
}

function save(state: PathState) {
  writeJson(FILE, state);
}

export function getPath(): PathState {
  return load();
}

export function updatePathMeta(patch: Partial<Pick<PathState, "domain" | "hypothesis" | "budgetB" | "startedAt">>): PathState {
  const state = load();
  Object.assign(state, patch);
  if (!state.startedAt && (patch.domain || patch.hypothesis)) {
    state.startedAt = new Date().toISOString();
  }
  save(state);
  return state;
}

export function togglePathTask(id: string, done?: boolean): PathState {
  const state = load();
  const task = state.tasks.find((t) => t.id === id);
  if (!task) throw new Error("未找到任务");
  task.done = done ?? !task.done;
  save(state);
  return state;
}

export function resetPath(): PathState {
  const state: PathState = { tasks: DEFAULT_TASKS.map((t) => ({ ...t, done: false })) };
  save(state);
  return state;
}
