const rerunFile = {
    "read":         vi.fn<(filepath: string) => Promise<string[]>>(),
    "makeAbsolute": vi.fn<(rerunFilepath: string, basePath: string) => Promise<void>>(),
};

export { rerunFile as RerunFile };
