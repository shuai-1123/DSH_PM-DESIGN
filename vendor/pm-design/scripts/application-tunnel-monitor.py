#!/usr/bin/env python3
import signal,subprocess,time,sys
host='pmhub.fun'
common=['/usr/bin/ssh','-o','BatchMode=yes','-o','ConnectTimeout=10','-o','IPQoS=none']
child=None
stopping=False
def stop(*_):
 global stopping
 stopping=True
 if child and child.poll() is None:child.terminate()
signal.signal(signal.SIGTERM,stop);signal.signal(signal.SIGINT,stop)
while not stopping:
 child=subprocess.Popen(common+['-NT','-o','ExitOnForwardFailure=yes','-o','ServerAliveInterval=15','-o','ServerAliveCountMax=2','-R','127.0.0.1:17459:127.0.0.1:7459',host])
 failures=0
 while not stopping:
  for _ in range(20):
   if stopping or child.poll() is not None:break
   time.sleep(1)
  if stopping or child.poll() is not None:break
  try:
   check=subprocess.run(common+[host,'curl -fsS --max-time 8 http://127.0.0.1:17459/api/health >/dev/null'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=20)
   failures=0 if check.returncode==0 else failures+1
  except subprocess.TimeoutExpired:failures+=1
  if failures>=2:
   print('Application tunnel health checks failed; reconnecting',flush=True);child.terminate();break
 if child.poll() is None:
  try:child.wait(timeout=5)
  except subprocess.TimeoutExpired:child.kill();child.wait()
 if not stopping:time.sleep(5)
