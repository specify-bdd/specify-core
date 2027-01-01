/**
 * Hooks Module
 *
 * Custom Cucumber hooks enabling core testing.
 */

import { globby        } from "globby";
import path              from "node:path";
import { pathToFileURL } from "node:url";
import { error         } from "node:console";

import {
    addAfterScenarioHook,
    addBeforeAllHook,
    addBeforeScenarioHook,
} from "@specify-bdd/specify";

import { config          } from "@/config/all";
import { CucumberManager } from "@/lib/CucumberManager";

import type { Jsonify, JsonObject } from "type-fest";

import type { CoreConfig                 } from "@/types";
import type { TestCaseDataLike           } from "@/lib/CucumberManager";
import type { SpecifyWorld, TestCaseData } from "@/lib/SpecifyWorld";

// Cucumber's parallel workers are threads which share the main process' cwd, so process.cwd() can't be relied upon here
const cwd = path.resolve(config.paths.testExecutionContext),
    pickleJar: Record<string, TestCaseData> = {}; // keep a store of pickles in the module scope so we can track test case attempts

let refsModules: JsonObject[] = [];

export function register(): void {
    addBeforeAllHook(
        async function (this: SpecifyWorld) {
            const modulePaths = await globby(this.parameters.refsPath, {
                cwd,
                "absolute":  true,
                "onlyFiles": true,
            });

            refsModules = await Promise.all(
                modulePaths.map((modulePath) =>
                    import(pathToFileURL(modulePath).href, {
                        "with": { "type": "json" },
                    }).then((mod) => ({ "ref": mod.default }) as JsonObject),
                ),
            );

            // warn if CucumberManager registered any duplicate step patterns
            // but only do it once per run (even if running multiple parallel workers)
            if (!process.env.CUCUMBER_WORKER_ID || process.env.CUCUMBER_WORKER_ID === "0") {
                Object.entries(CucumberManager.getInstance().patterns)
                    .filter((entry) => entry[1] > 1)
                    .forEach((entry) =>
                        error("WARNING: pattern '%s' was registered %d times.", entry[0], entry[1]),
                    );
            }
        },
        { "name": "Core before all hook" },
    );

    addBeforeScenarioHook(
        async function (this: SpecifyWorld, data: TestCaseDataLike) {
            this.config = config;
            this.quickRef.add(...refsModules, { "config": config as Jsonify<CoreConfig> });

            // attaching this pickle (test case) to the scenario World allows us to reference its data later
            // we'll use the existing pickle data if it exists in the store, but if not, we'll initialize a new entry
            this.testCase = pickleJar[data.pickle.id] ?? { "attempts": {}, "pickle": data.pickle };

            // add the pickle to the store, if necessary
            pickleJar[this.testCase.pickle.id] ??= this.testCase;

            // initialize an empty attempt object with a unique ID
            this.testCase.attempts[data.testCaseStartedId] = {};

            // initialize the file system namespace
            this.fs = { cwd };
        },
        { "name": "Core before scenario hook" },
    );

    addAfterScenarioHook(
        async function (this: SpecifyWorld, data: TestCaseDataLike) {
            // update the attempt data with results
            if (this.testCase) {
                this.testCase.attempts[data.testCaseStartedId] = data.result;
            }
        },
        { "name": "Core after scenario hook" },
    );
}
