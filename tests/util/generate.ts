import { mkdir, rm } from "node:fs/promises";
import { writeMat } from "./writemat";

const generateFile = async (
  length: number,
  samplingRate: number,
  mode: "random" | "sin" = "random",
) => {
  const recordValues: number[] = [];
  const recordValues2: number[] = [];

  for (let i = 0; i < length; i++) {
    if (mode === "random") {
      recordValues.push(Math.random() * 2 - 1);
    } else if (mode === "sin") {
      const period = Math.min(length / 4, 100);
      const value = Math.sin((i / period) * 2 * Math.PI);
      recordValues.push(value);
    }

    recordValues2.push(i % Math.floor(length / 4) === 0 ? 1 : 0);
  }

  const data = {
    evoked_flag: [0],
    ch_number: [1],
    record_points: [length],
    sampling_rate: [samplingRate],
    record_values: [recordValues, recordValues, recordValues2],
  };

  const fileName = `test_${length}_${mode}.anz`;

  await writeMat(`testfiles/_generated/${fileName}`, data);

  return fileName;
};

/**
 * Generates test files for performance testing.
 * Returns the generated files' names and number of samples
 */
export const generateFiles = async () => {
  await rm("testfiles/_generated", { recursive: true, force: true });
  await mkdir("testfiles/_generated", { recursive: true });

  const entries: [string, number][] = [];
  for (const n of [1000, 10_000, 100_000, 1_000_000, 10_000_000]) {
    entries.push([await generateFile(n, 100, "random"), n]);
    entries.push([await generateFile(n, 100, "sin"), n]);
  }

  return entries;
};
