/** CLI exit code 0 does not mean the model request succeeded. */
export function providerFailureMessage(output:string):string|null{
 if(/insufficient_balance_error|(?:HTTP\s*402|Error code:\s*402)[\s\S]{0,600}Insufficient Balance|Insufficient Balance[^\n]*(?:request_id|402)/i.test(output))
  return '模型服务账户余额不足（HTTP 402），未完成本次请求。请在模型服务商账户补充余额后重试，或选择已有可用额度的智能体。';
 return null;
}
