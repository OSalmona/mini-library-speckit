/** Runs once when the server starts, before it accepts requests. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      await import("./server/env");
    } catch (error) {
      // Refuse to start with bad settings (FR-017).
      console.error(error instanceof Error ? error.message : "Invalid settings.");
      process.exit(1);
    }
  }
}
