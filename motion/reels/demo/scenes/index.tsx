// Scene id (script.txt "== id") -> component. A scene with no component shows a placeholder.
import { Hook } from "./Hook";
import { How } from "./How";
import { Number } from "./Number";

export const scenes = {
  hook: Hook,
  how: How,
  number: Number,
};
