import { cycleProfile } from "./lib/cycle";

export default async function Command() {
  await cycleProfile(-1);
}
