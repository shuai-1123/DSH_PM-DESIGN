// Small console host for the embedded, reviewable PowerShell implementation.
// No execution-policy flags, elevation, policy changes or external script loading.
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Globalization;
using System.IO;
using System.Management.Automation;
using System.Management.Automation.Host;
using System.Management.Automation.Runspaces;
using System.Reflection;
using System.Security;
using System.Text;

sealed class RepairHost : PSHost {
    readonly Guid id=Guid.NewGuid(); readonly RepairUI ui=new RepairUI();
    public int ExitCode;
    public override Guid InstanceId {get{return id;}}
    public override string Name {get{return "PMDesignDSHRepair";}}
    public override Version Version {get{return new Version(1,0,0);}}
    public override PSHostUserInterface UI {get{return ui;}}
    public override CultureInfo CurrentCulture {get{return CultureInfo.CurrentCulture;}}
    public override CultureInfo CurrentUICulture {get{return CultureInfo.CurrentUICulture;}}
    public override void SetShouldExit(int exitCode){ExitCode=exitCode;}
    public override void EnterNestedPrompt(){throw new NotSupportedException();}
    public override void ExitNestedPrompt(){throw new NotSupportedException();}
    public override void NotifyBeginApplication(){}
    public override void NotifyEndApplication(){}
}
sealed class RepairUI : PSHostUserInterface {
    readonly RepairRaw raw=new RepairRaw();
    public override PSHostRawUserInterface RawUI {get{return raw;}}
    public override string ReadLine(){return Console.ReadLine();}
    public override SecureString ReadLineAsSecureString(){throw new NotSupportedException("No passwords requested by this tool.");}
    public override void Write(string value){Console.Write(value);}
    public override void Write(ConsoleColor fg,ConsoleColor bg,string value){Console.Write(value);}
    public override void WriteLine(string value){Console.WriteLine(value);}
    public override void WriteErrorLine(string value){Console.Error.WriteLine(value);}
    public override void WriteDebugLine(string value){Console.WriteLine(value);}
    public override void WriteVerboseLine(string value){Console.WriteLine(value);}
    public override void WriteWarningLine(string value){Console.WriteLine(value);}
    int last=-1;
    public override void WriteProgress(long source,ProgressRecord record){
        int bucket=record.PercentComplete/10;
        if(record.RecordType!=ProgressRecordType.Completed && bucket!=last){last=bucket;Console.WriteLine(record.Activity+": "+record.StatusDescription);}
    }
    public override Dictionary<string,PSObject> Prompt(string caption,string message,Collection<FieldDescription> descriptions){throw new NotSupportedException();}
    public override int PromptForChoice(string caption,string message,Collection<ChoiceDescription> choices,int defaultChoice){throw new NotSupportedException();}
    public override PSCredential PromptForCredential(string caption,string message,string userName,string targetName){throw new NotSupportedException();}
    public override PSCredential PromptForCredential(string caption,string message,string userName,string targetName,PSCredentialTypes allowed,PSCredentialUIOptions options){throw new NotSupportedException();}
}
sealed class RepairRaw : PSHostRawUserInterface {
    public override ConsoleColor BackgroundColor {get;set;}
    public override ConsoleColor ForegroundColor {get;set;}
    public override Size BufferSize {get{return new Size(120,3000);}set{}}
    public override Coordinates CursorPosition {get;set;}
    public override int CursorSize {get;set;}
    public override bool KeyAvailable {get{return false;}}
    public override Size MaxPhysicalWindowSize {get{return new Size(120,40);}}
    public override Size MaxWindowSize {get{return new Size(120,40);}}
    public override Coordinates WindowPosition {get;set;}
    public override Size WindowSize {get{return new Size(120,40);}set{}}
    public override string WindowTitle {get;set;}
    public override void FlushInputBuffer(){}
    public override BufferCell[,] GetBufferContents(Rectangle rectangle){throw new NotSupportedException();}
    public override KeyInfo ReadKey(ReadKeyOptions options){throw new NotSupportedException();}
    public override void ScrollBufferContents(Rectangle source,Coordinates destination,Rectangle clip,BufferCell fill){throw new NotSupportedException();}
    public override void SetBufferContents(Coordinates origin,BufferCell[,] contents){}
    public override void SetBufferContents(Rectangle rectangle,BufferCell fill){}
}
static class Launcher {
    static int Main(string[] args){
        Console.OutputEncoding=new UTF8Encoding(false);
        bool diagnose=false,noPause=false;string updateJob="";
        for(int i=0;i<args.Length;i++){string a=args[i];if(a=="--diagnose")diagnose=true;else if(a=="--no-pause")noPause=true;else if(a=="--update-job" && i+1<args.Length){updateJob=Path.GetFullPath(args[++i]);noPause=true;}else{Console.Error.WriteLine("Supported options: --diagnose --no-pause --update-job <file>");return 2;}}
        var host=new RepairHost(); int result=1;
        try {
            string script;
            using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("RepairScript"))
            using(var reader=new StreamReader(stream,Encoding.UTF8)){script=reader.ReadToEnd();}
            // Load functions without the standalone script's exit/pause wrapper.
            int end=script.LastIndexOf("if ($MyInvocation.InvocationName -ne '.') {",StringComparison.Ordinal);
            if(end<0)throw new InvalidDataException("Embedded implementation invalid.");
            script=script.Substring(0,end)+"\nif($UpdateJob){Invoke-UpdateRepair $UpdateJob}else{Invoke-Repair}\n";
            using(var runspace=RunspaceFactory.CreateRunspace(host)){
                runspace.Open();
                using(var ps=PowerShell.Create()){
                    ps.Runspace=runspace;
                    ps.AddScript(script).AddParameter("DiagnoseOnly",diagnose).AddParameter("NoPause",true).AddParameter("UpdateJob",updateJob);
                    var output=ps.Invoke(); foreach(var item in output)Console.WriteLine(item);
                    foreach(var error in ps.Streams.Error)Console.Error.WriteLine(error.ToString());
                    result=ps.HadErrors?1:host.ExitCode;
                }
            }
        }catch(Exception e){Console.Error.WriteLine("Repair stopped safely: "+e.Message);}
        if(!noPause){Console.WriteLine("Press Enter to close / 按回车关闭");Console.ReadLine();}
        return result;
    }
}
