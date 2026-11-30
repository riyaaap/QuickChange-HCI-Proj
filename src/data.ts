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

export const INITIAL_TASKS: Task[] = [
  {
    id: "boots",
    name: "Boots off",
    assignees: ["Maya", "Sam"],
    duration: 12,
    start: 0,
    mode: "parallel",
    instructions: "Maya releases the heel while Sam clears the trouser hem.",
  },
  {
    id: "shoes",
    name: "Shoes on",
    assignees: ["Maya"],
    duration: 8,
    start: 30,
    mode: "sequence",
    instructions: "Red character shoes placed toe-out beneath the bench.",
  },
  {
    id: "dress",
    name: "Step into dress",
    assignees: ["Maya", "Sam"],
    duration: 14,
    start: 16,
    mode: "sequence",
    instructions: "Keep skirt pooled and guide Maya's left foot first.",
  },
  {
    id: "fasten",
    name: "Fasten dress",
    assignees: ["Sam"],
    duration: 12,
    start: 27,
    mode: "sequence",
    instructions: "Close waist hook before pulling the zipper.",
  },
];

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
