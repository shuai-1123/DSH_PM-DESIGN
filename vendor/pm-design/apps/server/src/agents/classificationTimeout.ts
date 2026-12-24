/** Give every agent up to ten minutes per recognition attempt, including CLI startup. */
export function classificationTimeoutMs(_agent:string):number { return 10 * 60_000; }
