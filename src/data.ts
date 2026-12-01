export type TaskMode = "sequence" | "parallel";

/** One step of a costume change, placed on a seconds-based timeline. */
export type Task = {
  id: string;
  name: string;
  assignees: string[];
  duration: number; // seconds
  start: number; // seconds from the performer's exit
  mode: TaskMode;
  instructions: string;
  after?: string; // id of a task that must finish first
  custom?: boolean;
};

export const NAV_ITEMS = [
  {
    id: "overview",
    label: "Overview",
    icon: "home",
  },
  {
    id: "sequence",
    label: "Sequence",
    icon: "timeline",
  },
  {
    id: "map",
    label: "Map",
    icon: "map",
  },
  {
    id: "rehearsal",
    label: "Rehearse",
    icon: "timer",
  },
];

// Test plan: Maya walks 4 s from the SL exit to the dress at Booth 2, then
// "Step into dress" ends at 0:12 and Sam fastens 0:12–0:24, which overlaps his
// prop handoff (until 0:16) by four seconds.
export const INITIAL_TASKS: Task[] = [
  {
    id: "boots",
    name: "Boots off",
    assignees: ["Maya"],
    duration: 4,
    start: 0,
    mode: "sequence",
    instructions: "Maya releases the heel and steps out of both boots.",
  },
  {
    id: "shoes",
    name: "Shoes on",
    assignees: ["Maya"],
    duration: 8,
    start: 0,
    mode: "parallel",
    after: "dress",
    instructions: "Red character shoes placed toe-out beneath the bench.",
  },
  {
    id: "dress",
    name: "Step into dress",
    assignees: ["Maya", "Alex"],
    duration: 4,
    start: 0,
    mode: "sequence",
    after: "boots",
    instructions: "Keep skirt pooled and guide Maya's left foot first.",
  },
  {
    id: "fasten",
    name: "Fasten dress",
    assignees: ["Sam"],
    duration: 12,
    start: 0,
    mode: "sequence",
    after: "dress",
    instructions: "Close waist hook before pulling the zipper.",
  },
];

export const DEFAULT_DRESS_STATION = "booth2";
export const DEFAULT_PREP_NOTE =
  "Dress on rolling rack, zipper fully open. Pool skirt clockwise and place red character shoes toe-out beneath bench.";
export const DEFAULT_VERSION = 4;

export const REHEARSAL_STEPS = [
  {
    id: 0,
    name: "Coat off",
    owner: "Maya + Sam",
    estimate: 6,
    actual: 5,
  },
  {
    id: 1,
    name: "Boots off",
    owner: "Maya",
    estimate: 8,
    actual: 12,
  },
  {
    id: 2,
    name: "Step into dress",
    owner: "Maya + Sam",
    estimate: 12,
    actual: 11,
  },
  {
    id: 3,
    name: "Fasten dress",
    owner: "Alex + Sam",
    estimate: 9,
    actual: 9,
  },
  {
    id: 4,
    name: "Shoes on",
    owner: "Maya",
    estimate: 8,
    actual: 7,
  },
];
