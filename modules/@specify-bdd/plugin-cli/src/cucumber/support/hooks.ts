/**
 * Hooks Module
 *
 * Custom Cucumber hooks enabling CLI testing.
 */

import { addAfterAllHook, addAfterScenarioHook, addBeforeScenarioHook } from "@specify-bdd/specify";

import * as fs from "node:fs/promises";

import type { JsonObject } from "type-fest";

import type { SpecifyWorldWithCLIPlugin } from "@/interfaces/cli";

const cliFiles: string[] = [];

export function register(): void {
    addBeforeScenarioHook(
        async function (this: SpecifyWorldWithCLIPlugin): Promise<void> {
            // initialize the CLI namespace
            this.plugins.cli = {
                "files": {
                    "created": cliFiles,
                },
            };
        },
        { "name": "CLI plugin before scenario hook" },
    );

    addAfterScenarioHook(
        async function (this: SpecifyWorldWithCLIPlugin): Promise<void> {
            // terminate any remaining shell sessions
            await this.plugins.cli.manager?.killAllSessions();
        },
        { "name": "CLI plugin after scenario hook" },
    );

    addAfterAllHook(
        async function (this: { "parameters": JsonObject }): Promise<void> {
            const promises = [];

            // the type of "this" in BeforeAll/AfterAll hooks (which do not have a world instance) is not given by the
            // Cucumber documentation
            if (this?.parameters.cliCleanup) {
                for (const file of cliFiles) {
                    promises.push(fs.unlink(file));
                }
            }

            await Promise.all(promises);
        },
        { "name": "CLI plugin after all hook" },
    );
}
