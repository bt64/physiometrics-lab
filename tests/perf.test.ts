import { describe, test, expect, afterAll } from "bun:test";
import { Data } from "../src/data";
import { generateFiles } from "./util/generate";

const files = await generateFiles();
const benchmarkResults: { file: string; size: number; time: number }[] = [];

describe("measuring file loading times", () => {
  afterAll(() => {
    console.log(" Benchmark results:");
    for (const result of benchmarkResults) {
      const size = (result.size / 1_000_000).toFixed(3) + " MB";
      const time = result.time.toFixed(2) + " ms";
      console.log(`  ${result.file.padEnd(26, " ")} ${size.padEnd(14, " ")} ${time}`);
    }
  });

  test.each(files)("loads %s successfully", async (fileName, n) => {
    const data = new Data();
    const file = Bun.file(new URL(`../testfiles/_generated/${fileName}`, import.meta.url));
    const before = performance.now();
    await data.loadFromFile(new File([file], fileName));
    const after = performance.now();

    benchmarkResults.push({ file: fileName, size: file.size, time: after - before });

    expect(data.fileName).toBe(fileName);
    expect(data.data.length).toBe(n);
  });
});
