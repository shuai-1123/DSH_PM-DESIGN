export function releaseLockPath(root:string,kind?:string):string;
export function processAlive(pid:number):boolean;
export function acquireReleaseLock(root:string,kind?:string):{setWorker(pid:number|null):void;release():void;file:string;token:string};

export function isReleaseLockActive(root:string,kind?:string):boolean;
