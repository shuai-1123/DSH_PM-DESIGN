/** A nonblocking guardian around build scripts which themselves use spawnSync.
 * Owns the whole script process group; parent death must not orphan rsync/ssh. */
import {spawn} from "node:child_process";
const parent=Number(process.argv[2]),script=process.argv[3],args=process.argv.slice(4);
if(!Number.isInteger(parent)||parent<=1||!script)throw new Error("Invalid release worker arguments");
const child=spawn(process.execPath,[script,...args],{stdio:["ignore","inherit","inherit"],env:{...process.env,PM_RELEASE_GUARDED:"1"},detached:process.platform!=="win32"});
let stopping=false,killTimer;
function kill(sig){try{process.kill(process.platform==="win32"?child.pid:-child.pid,sig);}catch{}}
function stop(){if(stopping)return;stopping=true;kill("SIGTERM");killTimer=setTimeout(()=>kill("SIGKILL"),2000);}
const monitor=setInterval(()=>{try{process.kill(parent,0);}catch{stop();}},1000);
process.on("SIGTERM",stop);process.on("SIGINT",stop);process.on("SIGHUP",stop);
child.on("error",error=>{console.error(error.message);clearInterval(monitor);process.exitCode=1;});
child.on("close",code=>{
 clearInterval(monitor);clearTimeout(killTimer);
 // A script can exit without waiting for its descendants. Reap that group too.
 kill("SIGKILL");process.exitCode=stopping?130:(code??1);
});
