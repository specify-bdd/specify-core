import path from "node:path";

import { config   } from "@/config/all";
import { register } from "@/cucumber/support/hooks";

const { mockAddBeforeAllHook, mockAddBeforeScenarioHook } = vi.hoisted(() => {
    return { "mockAddBeforeAllHook": vi.fn(), "mockAddBeforeScenarioHook": vi.fn() };
});

vi.mock("@specify-bdd/specify", () => ({
    "addAfterScenarioHook":  vi.fn(),
    "addBeforeAllHook":      mockAddBeforeAllHook,
    "addBeforeScenarioHook": mockAddBeforeScenarioHook,
}));

describe("core hooks", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    describe("before all", () => {
        it("resolves a relative refs path from the test execution context, not the process' cwd", async () => {
            const world = {
                "fs":         { "cwd": "" },
                "parameters": { "refsPath": "../specify.refs.json" },
                "quickRef":   { "add": vi.fn() },
            };

            // only the first worker checks for duplicate step patterns, which needs a CucumberManager
            vi.stubEnv("CUCUMBER_WORKER_ID", "1");

            register();

            const [beforeAll] = mockAddBeforeAllHook.mock.calls[0];
            const [beforeScenario] = mockAddBeforeScenarioHook.mock.calls[0];

            await beforeAll.call(world);
            await beforeScenario.call(world, { "pickle": { "id": "1" }, "testCaseStartedId": "1" });

            expect(world.quickRef.add).toHaveBeenCalledWith(
                { "ref": expect.objectContaining({ "exitCode": expect.anything() }) },
                expect.anything(),
            );
        });
    });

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
