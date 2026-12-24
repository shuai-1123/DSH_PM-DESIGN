declare module "unzipper" {
  const unzipper: { Open: { buffer(input: Buffer): Promise<{files:Array<{path:string;type:string;buffer():Promise<Buffer>}>}> } };
  export default unzipper;
}
