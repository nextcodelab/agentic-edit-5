import {buildPrompt,compilePlan,frameOf} from '../../core/agent-plan.mjs';
import './agentControls.css';
import { Button, TextArea } from '../../components/ui';
import { useState,useRef,useEffect } from "react";
import type { Action, Project, ToolsConfig } from "../../shared/types";
import { ActionIcon } from "../../components/ActionIcon";
export function AssistantPanel({
  project,
  tools,
  selected,
  frame,
  skillIds,
  onApply,
  onTask,
  onClose,
  onLog,
  t,
}: {
  project: Project;
  tools: ToolsConfig | null;
  selected: string | null;
  frame: number;
  skillIds: string[];
  onApply: (a: Action,base:Project,at:number) => void;
  onTask:(status:'running'|'completed'|'error'|'idle',message:string,progress:number|null)=>void;
  onClose: () => void;
  onLog: (s: string) => void;
  t: (s: string) => string;
}) {
  const [provider,setProvider]=useState<'codex'|'claude'|'local'>(()=> {
    const saved=localStorage.getItem('aep.agent.provider');
    return saved==='claude'||saved==='local'?saved:'codex';
  });
  const [mode,setMode]=useState('review');
  const pending=useRef(0);
  const scroll=useRef<HTMLDivElement>(null);
  const label=provider==='codex'?'Codex':provider==='claude'?'Claude Code':t('Local model');
  useEffect(()=>()=>{if(pending.current){pending.current=0;void window.studio.cancelAgent();onTask('idle',t('Cancelled'),null);}},[]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; text: string; action?: Action; base?:Project; at?:number; label?:string }[]
  >([]);
  useEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[messages,busy]);
  const describe=(a:Action)=> (a.actions??[a]).map(op=>op.type+' · '+t('Frame')+' '+frameOf(project,op,frame)).join(' / ');
  const send = async () => {
    const text = input.trim();
    if (!text || busy || pending.current) return;
    setBusy(true);
    onLog(
      "assistant · " + (text.startsWith("/") ? text.split(" ")[0] : "request"),
    );
    const request=Date.now();
    pending.current=request;
    const origin=label+' · '+t('Frame')+' '+frame;
    onTask('running',origin+' · '+t('Working…'),null);
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    try {
      let response: { message: string; action?: Action };
      if (text === "/help")
        response = {
          message: t(
            "Commands: /status, /split, /mute. Select a clip and position the playhead first.",
          ),
        };
      else if (text === "/status")
        response = {
          message:
            project.name +
            " · " +
            project.clips.length +
            " " +
            t("Clips") +
            " · " +
            frame +
            " f",
        };
      else if (text === "/mute" && selected)
        response = {
          message: t("Toggle clip audio"),
          action: { type: "mute", clipId: selected },
        };
      else if (text === "/split" && selected) {
        let start = 0;
        for (const c of project.clips) {
          if (c.id === selected) break;
          start += c.frames;
        }
        response = {
          message: t("Split at playhead"),
          action: { type: "split", clipId: selected, offset: frame - start },
        };
      } else if (text.startsWith("/"))
        response = { message: t("Unknown command or no clip selected.") };
      else if(provider!=='local'){
        const plan=await window.studio.planAgent({provider,prompt:buildPrompt(project,frame,selected,text,mode==='ask',
          messages.slice(-6).map(({role,text})=>({role,text})))});
        if(request!==pending.current)return;
        response={message:plan.message,action:compilePlan(project,plan.commands,mode==='ask')};
      }
      else if (!tools?.llama || !tools?.model)
        response = {
          message: t(
            "Configure a local model in Tools for AI responses, or use /help.",
          ),
        };
      else {
        response = await window.studio.askAssistant(project, text, skillIds);
      }
      if(request!==pending.current)return;
      let action=mode==='ask'?undefined:response.action;
      const summary=action?describe(action):'';
      if(action && mode==='live'){
        onTask('running',label+' · '+summary,80);
        await new Promise(resolve=>setTimeout(resolve,220));
        if(request!==pending.current)return;
        onApply(action,project,frame);
        action=undefined;
      }
      const outcome=action?t('Review edits'):summary?t('Applied'):t('No edits');
      onTask('completed',summary?label+' · '+outcome+' · '+summary:origin+' · '+outcome,100);
      setMessages((m) => [
        ...m.map(row=>({...row,action:undefined,base:undefined})),
        { role: "assistant", text: response.message, action, base:action?project:undefined,at:frame,label:label+' · '+outcome+(summary?' · '+summary:'') },
      ]);
    } catch (e) {
      if(request!==pending.current)return;
      onTask('error',origin+' · '+String(e),null);
      setInput(old=>old||text);
      setMessages((m) => [...m, { role: "assistant", text: String(e) }]);
    } finally {
      if(pending.current===request){pending.current=0;setBusy(false);}
    }
  };
  return (
    <aside className="assistant-panel">
      <header>
        <div>
          <small>{t("LOCAL STUDIO")}</small>
          <h2>{t("Assistant")}</h2>
        </div>
        <Button aria-label={t("Close")} title={t("Close")} onClick={onClose}>
          <ActionIcon action="Close"/>
        </Button>
      </header>
      <div className="agent-pickers">
        <select aria-label={t('Agent')} title={t('Agent')} value={provider} disabled={busy}
          onChange={e=>{setProvider(e.target.value as typeof provider);localStorage.setItem('aep.agent.provider',e.target.value);setMessages([]);}}>
          <option value="codex">Codex CLI</option><option value="claude">Claude Code</option>
          <option value="local">{t('Local model')}</option>
        </select>
        <select aria-label={t('Edit mode')} title={t('Edit mode')} value={mode} disabled={busy} onChange={e=>setMode(e.target.value)}>
          <option value="review">{t('Review edits')}</option><option value="live">{t('Live edit')}</option><option value="ask">{t('Ask only')}</option>
        </select>
      </div>
      <div className="messages" role="log" ref={scroll}>
        {!messages.length && (
          <div className="agent-hints">
            <p>{t('Select a clip and place the playhead where you want to edit.')}</p>
            {['Split at playhead','Slow zoom on the selected clip','Add a title here'].map(hint=>
              <Button key={hint} title={t(hint)} aria-label={t(hint)} onClick={()=>setInput(t(hint))}><ActionIcon action={hint}/>{t(hint)}</Button>)}
          </div>
        )}
        {messages.map((m, i) => (
          <div className={"message " + m.role} key={i}>
            {m.label && <small>{m.label}</small>}
            <span>{m.text}</span>
            {m.action && m.base!==project && <small>{t('Timeline changed. Request a fresh edit.')}</small>}
            {m.action && mode!=="ask" && (
              <Button
                disabled={busy||project!==m.base}
                title={project!==m.base?t('Timeline changed. Request a fresh edit.'):t("Apply proposal")}
                onClick={() => {
                  try {
                    onApply(m.action!,m.base!,m.at!);
                    onTask('completed',label+' · '+t('Applied')+' · '+m.action!.type+' · '+t('Frame')+' '+frameOf(project,m.action,m.at!),100);
                    setMessages((old) =>
                      old.map((x, j) =>
                        j === i ? { ...x, action: undefined, base:undefined,label:label+" · "+t("Applied") } : x,
                      ),
                    );
                  } catch (e) {
                    setMessages((old) => [
                      ...old,
                      { role: "assistant", text: String(e) },
                    ]);
                  }
                }}
              >
                <ActionIcon action="Apply proposal"/>{t("Apply proposal")}
              </Button>
            )}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <small>{t('Frame')} {frame} · {provider==='local'?t('Local model'):t('Sends chat and timeline data to the selected CLI.')}</small>
        <TextArea
          aria-label={t("Message")}
          placeholder={t("Message")}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
        />
        {busy ? <Button type="button" title={t('Cancel')} onClick={()=>{
          pending.current=0;setBusy(false);if(provider!=='local')void window.studio.cancelAgent();onTask('idle',t('Cancelled'),null);
        }}><ActionIcon action="Cancel"/>{t('Cancel')}</Button> : <Button type="submit" title={t(busy ? "Working…" : "Send")} className="primary" disabled={busy || !input.trim()}>
          <ActionIcon action={busy ? "Working…" : "Send"}/>{t(busy ? "Working…" : "Send")}
        </Button>}
      </form>
    </aside>
  );
}
