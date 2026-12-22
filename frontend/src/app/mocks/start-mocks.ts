// Production and real-API development never import MSW.
export function startMocks(): Promise<void> {
    return Promise.resolve();
}
