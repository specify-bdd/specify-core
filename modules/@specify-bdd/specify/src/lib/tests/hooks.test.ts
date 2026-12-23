import path from "node:path";

import { config   } from "@/config/all";
import { register } from "@/cucumber/support/hooks";

const { mockAddBeforeScenarioHook } = vi.hoisted(() => {
    return { "mockAddBeforeScenarioHook": vi.fn() };
});

vi.mock("@specify-bdd/specify", () => ({
    "addAfterScenarioHook":  vi.fn(),
    "addBeforeAllHook":      vi.fn(),
    "addBeforeScenarioHook": mockAddBeforeScenarioHook,
}));

describe("core hooks", () => {
    describe("before scenario", () => {
        it("starts each scenario in the test execution context, not the process' cwd", async () => {
            const world = { "fs": { "cwd": "" }, "quickRef": { "add": vi.fn() } };

            register();

            const [handler] = mockAddBeforeScenarioHook.mock.calls[0];

            await handler.call(world, { "pickle": { "id": "1" }, "testCaseStartedId": "1" });

            expect(world.fs.cwd).toBe(path.resolve(config.paths.testExecutionContext));
            expect(world.fs.cwd).not.toBe(process.cwd());
        });
    });
});
