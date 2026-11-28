import { ErrorDialog } from "./error-dialog";
import type { Loader } from "./loader";

type HistoryEntry = {
  name: string;
  date: number;
  data: string;
};

export class History {
  private files: HistoryEntry[] = this.getFiles();
  private container: HTMLDivElement = document.querySelector("#history-dialog div")!;

  constructor(private loader: Loader) {
    this.display();
  }

  private bufferToHex(buffer: ArrayBuffer) {
    return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  private bufferToBase64(buffer: ArrayBuffer) {
    const bin = [...new Uint8Array(buffer)].map((b) => String.fromCodePoint(b)).join("");
    return btoa(bin);
  }

  private base64ToBuffer(base64: string) {
    const bin = atob(base64);
    return Uint8Array.from(bin, (c) => c.codePointAt(0)!).buffer;
  }

  private base64ToFile(base64: string, name: string) {
    const buffer = this.base64ToBuffer(base64);
    return new File([buffer], name, { type: "application/octet-stream" });
  }

  private async getHash(file: File) {
    const buf = await file.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return this.bufferToHex(hash);
  }

  private removeByKey(key: string) {
    localStorage.removeItem(key);
  }

  private getFiles() {
    const entries: HistoryEntry[] = [];

    for (const key in localStorage) {
      if (key.startsWith("pml_")) {
        const entry = localStorage.getItem(key)!;

        try {
          entries.push(JSON.parse(entry) as HistoryEntry);
        } catch (e: unknown) {
          const msg = (e as SyntaxError).message;

          // remove any corrupted entries
          console.log(
            `Failed to parse history entry [${entry.slice(0, 64)}...]\n${msg}\nREMOVED FILE`,
          );

          this.removeByKey(key);

          continue;
        }
      }
    }

    return entries.sort((a, b) => b.date - a.date);
  }

  /**
   * Displays the history of previously loaded files in the history dialog.
   * Each file is represented by a button that, when clicked, will load the file into the application.
   * If no files are found in the history, a message is displayed instead.
   */
  private display() {
    this.container.replaceChildren();
    this.files = this.getFiles();

    if (this.files.length === 0) {
      const div = document.createElement("div");
      const span = document.createElement("span");
      div.classList.add("secondary");
      span.textContent = "No previously loaded files found in history.";
      div.appendChild(span);
      this.container.appendChild(div);
      return;
    }

    for (const entry of this.files) {
      const div = document.createElement("div");

      const p = document.createElement("p");
      p.textContent = entry.name;

      const span = document.createElement("span");
      span.textContent = new Date(entry.date).toLocaleString();

      const loadbutton = document.createElement("button");
      loadbutton.textContent = "LOAD";
      loadbutton.popoverTargetElement = document.querySelector("#history-dialog")!;
      loadbutton.popoverTargetAction = "close";

      const removebutton = document.createElement("button");
      removebutton.textContent = "REMOVE";
      removebutton.classList.add("secondary");

      loadbutton.addEventListener("click", () => {
        const file = this.base64ToFile(entry.data, entry.name);
        this.loader.load(file);
      });

      removebutton.addEventListener("click", async () => {
        const file = this.base64ToFile(entry.data, entry.name);
        await this.removeFile(file);
        this.display();
      });

      p.append(span);
      div.append(p, loadbutton, removebutton);
      this.container.append(div);
    }
  }

  /**
   * Adds a file to the history by storing its base64 representation in localStorage.
   */
  public async addFile(file: File) {
    const hash = await this.getHash(file);
    const entry: HistoryEntry = {
      name: file.name,
      date: Date.now(),
      data: this.bufferToBase64(await file.arrayBuffer()),
    };

    try {
      localStorage.setItem("pml_" + hash, JSON.stringify(entry));
      this.display();
    } catch (error) {
      console.warn("Unable to save file history.", error);
      ErrorDialog.show(
        "Unable to save file history. Storage may be full, try deleting old files from the history.",
      );
    }
  }

  /**
   * Removes a file from the history.
   */
  public async removeFile(file: File) {
    const hash = await this.getHash(file);
    this.removeByKey("pml_" + hash);
    this.display();
  }
}
