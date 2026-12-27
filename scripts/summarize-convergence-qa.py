import json,pathlib
root=pathlib.Path(__file__).resolve().parent.parent;out=root/'artifacts/release29'
report={'passed':True,'model':'deepseek-flash','reasoningEffort':'low','dshVersion':'0.2.2-rc.1','platform':'darwin','realModelInference':True,'automatedHumanStructureAnswers':True,'measurement':'one paired real-model run per scenario, turn start to formal prototype+PRD read-back; model output lengths can vary','scenarios':{}}
for scenario,folder in [('field','optimized-field-release'),('pages','optimized-pages')]:
 entries={}
 for label,name in [('before','baseline-'+scenario),('after',folder)]:
  summary=json.loads((out/name/'summary.json').read_text());timings=json.loads((out/name/'timings.json').read_text());assert summary['passed'] and summary['browser']['passed'] and summary['verification']['ready']
  entries[label]={'version':summary['pluginVersion'],'formalBackfillMs':summary['generationToBackfillMs'],'commitMs':summary['generationToCommitMs'],'turnEndMs':summary['generationToTurnEndMs'],'toolCalls':len(timings['calls']),'failedTools':sum(c.get('error') is True for c in timings['calls']),'tools':[c['name'] for c in timings['calls']],'steps':sum(e['type']=='step/start' for e in timings['events']),'modelToolInputBytes':sum(c['inputBytes'] for c in timings['calls']),'verification':summary['verification'],'browser':summary['browser'],'prototypeCharacters':len((out/name/'generated-prototype.html').read_text()),'prdCharacters':len((out/name/'generated-prd.md').read_text())}
 entries['backfillReductionPercent']=round((1-entries['after']['formalBackfillMs']/entries['before']['formalBackfillMs'])*100,1);report['scenarios'][scenario]=entries
(out/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:{'beforeMs':v['before']['formalBackfillMs'],'afterMs':v['after']['formalBackfillMs'],'reductionPercent':v['backfillReductionPercent']} for k,v in report['scenarios'].items()}))
