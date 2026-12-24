import fs from 'node:fs';import path from 'node:path';
export function adaptDirectShare(root){
 const file=path.join(root,'vendor/pm-design/apps/web/src/components/ShareDialog.tsx');let text=fs.readFileSync(file,'utf8');
 if(text.includes('HARNESS_DIRECT_SHARE'))return;
 const marker='          // HARNESS_EXPLICIT_SHARE: opening the dialog never uploads documents.';
 if(!text.includes(marker))throw new Error('Independent share adaptation boundary missing');
 text=text.replace(marker,'          // HARNESS_DIRECT_SHARE: the project Share action explicitly publishes the current saved snapshot.\n          if (canManage && !cancelled) await publishRemote();');
 const existing='            } catch {\n              /* ignore */\n            }\n            return;\n          }\n\n          // HARNESS_DIRECT_SHARE';
 if(!text.includes(existing))throw new Error('Stable-link share boundary missing');
 text=text.replace(existing,'            } catch {\n              /* ignore */\n            }\n            if (canManage && !cancelled) await publishRemote();\n            return;\n          }\n\n          // HARNESS_DIRECT_SHARE');
 text=text.replace('设计保存在本地。点击“上传并生成链接”后，才会将当前已保存的原型、PRD 和引用附件上传到原分享服务器；后续修改需重新上传。','点击分享即生成当前已保存的原型和 PRD 链接。后续本地修改不会自动上传，再次分享可更新同一链接。');
 text=text.replace('还没有分享链接。','还没有分享链接，请重试。');
 fs.writeFileSync(file,text);
}
