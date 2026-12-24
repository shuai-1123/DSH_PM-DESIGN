import json,pathlib,urllib.request
from dotenv import dotenv_values
home=pathlib.Path('/home/ubuntu/pm-design-xiaop-runtime')
env=dotenv_values(home/'runtime.env')
base='http://127.0.0.1:8643'
headers={'Authorization':'Bearer '+env['API_SERVER_KEY'],'Content-Type':'application/json'}
def request(path,body=None):
 r=urllib.request.urlopen(urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers=headers),timeout=180)
 return json.load(r)
tools=request('/v1/toolsets')
items=tools.get('data')
assert tools.get('platform')=='api_server' and isinstance(items,list) and items, 'unrecognized toolsets response'
assert all(isinstance(x.get('enabled'),bool) for x in items), 'missing enabled status'
enabled=[x.get('name',x.get('id')) for x in items if x.get('enabled')]
assert not enabled, 'native tools remain enabled'
print('Toolsets verified: zero enabled')
model=request('/v1/models')['data'][0]['id']
a=request('/v1/chat/completions',{'model':model,'stream':False,'messages':[{'role':'user','content':'仅回复 ISOLATION_A_OK，不使用工具。'}]})
assert 'ISOLATION_A_OK' in a['choices'][0]['message']['content']
b=request('/v1/chat/completions',{'model':model,'stream':False,'messages':[{'role':'user','content':'仅回复 ISOLATION_B_OK，不使用工具。'}]})
assert 'ISOLATION_B_OK' in b['choices'][0]['message']['content']
assert 'ISOLATION_A_OK' not in b['choices'][0]['message']['content']
print('Two stateless inference requests passed')
