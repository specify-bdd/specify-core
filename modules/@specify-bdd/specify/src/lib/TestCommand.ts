/**
 * TestCommand class module
 *
 * Conduct tests by using Cucumber to translate Gherkin specifications into
 * actionable, automated tests.
 */

import merge              from "deepmerge";
import assert             from "node:assert/strict";
import fs                 from "node:fs";
import path               from "node:path";
import { serializeError } from "serialize-error";

import { Command, CommandResultStatus } from "./Command";
import { CucumberAPI                  } from "./CucumberAPI";
import { RerunFile                    } from "./RerunFile";

import type {
    IConfiguration,
    IRunConfiguration,
    IRunEnvironment,
    IRunResult,
} from "@cucumber/cucumber/api";

import type { CommandOptions, CommandResult, CommandResultDebugInfo } from "./Command";

export const TEST_COMMAND_DEFAULT_OPTS: TestCommandOptions = {
    "cucumber": {
        "format": [],
        "import": [],
        "paths":  [],
        "tags":   "",
    },
    "debug":                    false,
    "gherkinPaths":             [],
    "logPath":                  `./specify-test-log-${Date.now()}.json`,
    "testExecutionContextPath": ".",
};

export interface TestCommandArguments {
    parallel?: number;
    paths?: string[];
    rerun?: string;
    rerunFile?: string;
    retry?: number;
    retryTag?: string;
    tags?: string[];
    watch?: boolean;
}

export interface TestCommandOptions extends CommandOptions {
    cucumber?: Partial<IConfiguration>;
    gherkinPaths?: string[];
    plugins?: string[];
    testExecutionContextPath?: string;
}

export interface TestCommandResult extends CommandResult {
    debug?: TestCommandResultDebugInfo;
}

export interface TestCommandResultDebugInfo extends CommandResultDebugInfo {
    args?: TestCommandArguments;
    cucumber?: {
        runConfiguration?: IRunConfiguration;
        runEnvironment?: IRunEnvironment;
        runResult?: IRunResult;
    };
}

export class TestCommand extends Command {
    /**
     * A raw Cucumber configuration.
     */
    cucumber: Partial<IConfiguration>;

    /**
     * A list of paths to Gherkin feature files this Command should execute.
     */
    gherkinPaths: string[];

    /**
     * Flag this test execution for no-op output error message handling.
     */
    #isRerunExecution: boolean;

    /**
     * The path to the file to load for rerun executions.
     */
    #rerunFilePath: string;

    /**
     * The context in which this command's test execution will take place.
     */
    testExecutionContextPath: string;

    /**
     * Parse user arguments and options data to prepare operational parameters
     *
     * @param userOpts - User-supplied options
     */
    constructor(userOpts: TestCommandOptions = {}) {
        const mergedOpts = merge.all([
            {},
            TEST_COMMAND_DEFAULT_OPTS,
            userOpts,
        ]) as TestCommandOptions;

        super({
            "debug":   mergedOpts.debug,
            "logPath": mergedOpts.logPath,
        });

        this.#isRerunExecution = false;
        this.#rerunFilePath = "";

        // these type casts are necessary to reassure TS even though the object merge above will ensure we have default values
        this.cucumber = mergedOpts.cucumber as Partial<IConfiguration>;
        this.gherkinPaths = mergedOpts.gherkinPaths as string[];
        this.testExecutionContextPath = mergedOpts.testExecutionContextPath as string;

        // Cucumber formatters ensure that user's test result details are logged in some permanent form
        this.cucumber.format ??= [];
        this.cucumber.format.push(["json", this.logPath]);
    }

    /**
     * Execute tests with Cucumber.  Consider a no-op result from Cucumber to
     * be an error condition.
     *
     * @param userArgs - User-supplied arguments
     *
     * @returns The Command result
     */
    async execute(userArgs: TestCommandArguments): Promise<TestCommandResult> {
        const testRes: TestCommandResult = {
            "ok":     false,
            "status": CommandResultStatus.error,
        };

        if (this.debug) {
            testRes.debug = { "args": userArgs };
        }


        try {
            const cucumberConfig    = await this.#buildCucumberConfig(userArgs);
            const cucumberRunConfig = await CucumberAPI.loadConfiguration(cucumberConfig);
            const cucumberEnv       = { "cwd": this.testExecutionContextPath, "debug": this.debug };

            if (this.debug) {
                // without the ignore comment below, TS complains that testRes.debug might be undefined, even though it
                // is definitely defined because we set it in the debug conditional above
                // @ts-ignore
                testRes.debug.cucumber = {
                    "runConfiguration": cucumberRunConfig,
                    "runEnvironment":   cucumberEnv,
                };
            }

            const cucumberRes = await CucumberAPI.runCucumber(cucumberRunConfig, cucumberEnv);

            await RerunFile.makeAbsolute(this.#rerunFilePath, process.cwd());

            if (this.debug) {
                // same issue here with testRes.debug maybe but definitely not being undefined
                // @ts-ignore
                testRes.debug.cucumber.runResult = cucumberRes;
            }

            testRes.ok = cucumberRes.success;
            testRes.status = cucumberRes.success
                ? CommandResultStatus.success
                : CommandResultStatus.failure;
        } catch (err) {
            if (err instanceof Error && err.message === "No tests were executed." && this.#isRerunExecution) {
                err.message = "No failed tests to rerun.";
            }

            testRes.error = serializeError(err);
        }

        return testRes;
    }

    /**
     * Build a ready-to-use Cucumber configuration based on command line args
     * and initialized Command options.
     *
     * @param args - Command line arguments
     *
     * @returns The Cucumber configuration
     *
     * @throws Error
     * If any command line args are invalid for this Command.
     */
    async #buildCucumberConfig(args: TestCommandArguments): Promise<Partial<IConfiguration>> {
        const config  = merge({}, this.cucumber) as Partial<IConfiguration>;
        const optKeys = Object.keys(args) as Array<keyof TestCommandArguments>

        for (const optKey of optKeys) {
            let optVal = args[optKey];

            switch (optKey) {
                case "parallel":
                    config.parallel = optVal as number;
                    break;
                case "paths":
                    config.paths = this.#parsePathArgs(optVal as string[]);
                    break;
                case "rerun":
                    // this is handled below, needs path complete first
                    break;
                case "rerunFile":
                    config.format ??= []; // config.format might not be initialized
                    config.format.push("rerun:" + optVal as string);
                    this.#rerunFilePath = optVal as string;
                    break;
                case "retry":
                    config.retry = optVal as number;
                    break;
                case "retryTag":
                    config.retryTagFilter = optVal as string;
                    break;
                case "tags":
                    optVal = Array.isArray(optVal) ? optVal as string[] : [optVal as string];
                    optVal.push(...(config.tags ?? [])); // config.tags might not be initialized
                    config.tags = this.#parseTagArgs(optVal);
                    break;
                case "watch":
                    break; // this is handled by TestCommandWatcher
                default:
                    throw new Error(`Option "--${optKey}" not being used to configure Cucumber`);
            }
        }

        // Cucumber errors if retry === 0 while retryTagFilter is truthy
        if (config.retry === 0) {
            delete config.retryTagFilter;
        }

        if (args.rerun) {
            if (!this.#rerunFilePath) {
                throw new Error("No rerun file provided for rerun execution!");
            }

            this.#isRerunExecution = true;
            config.paths = await RerunFile.read(this.#rerunFilePath);
        }

        return config;
    }

    /**
     * Parse loose arguments as paths.  Any loose args that are not valid file
     * system paths will throw an error.
     *
     * @param pathArgs - The path arguments to parse
     *
     * @returns The list of parsed paths
     *
     * @throws Error
     * If any path argument does cannot be confirmed by node:fs to exist on the
     * file system.
     */
    #parsePathArgs(pathArgs: string[]): string[] {
        let paths = [];

        // parse path arguments and ensure all of them are valid
        for (const pathArg of pathArgs) {
            const [filePath, fileLine] = pathArg.split(":");
            const absFilePath          = path.resolve(filePath);
            const absFilePathLine      = fileLine ? `${absFilePath}:${fileLine}` : absFilePath;

            assert.ok(fs.existsSync(absFilePath), new Error(`Invalid path: ${pathArg}`));

            paths.push(absFilePathLine);
        }

        // if no path arguments were supplied, fall back to the default gherkin path
        if (!paths.length) {
            paths = this.gherkinPaths.map((gherkinPath) => path.resolve(gherkinPath));
        }

        return paths;
    }

    /**
     * Filter and join Cucumber tag expressions into a single conjunction.
     *
     * @param tags - The list of tags to parse
     *
     * @returns The unified tag expression
     */
    #parseTagArgs(tags: string[]): string {
        return tags
            .filter((tag) => tag.trim().length)
            .map((tag) => `(${tag})`)
            .join(" and ");
    }
}
