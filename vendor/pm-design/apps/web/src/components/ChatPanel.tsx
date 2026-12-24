import { useEffect, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { ChatSession } from "./ChatSession";

type Props = {
  headerActionsTarget?:HTMLElement|null;
  projectId: string;
  canEdit: boolean;
  onView: () => void;
};

type NavState = {
  autoMessage?: string;
  initialModel?: string;
  citedContext?: string;
  citedQuery?: string;
  initialAttachments?: Array<{
    id: string;
    filename: string;
    size: number;
    hasText: boolean;
  }>;
} | null;

export function ChatPanel({ projectId, canEdit, onView,headerActionsTarget }: Props) {
  const location = useLocation();
  const [searchParams,setSearchParams]=useSearchParams();
  const preferredThreadId=searchParams.get("threadId")||sessionStorage.getItem("pm-browser-active-thread:"+projectId)||null;
  // The initial threadId update replaces router state before history is ready.
  // Keep the home submission for this mounted project until ChatSession sends it.
  const homeSubmission = useRef({projectId, state: location.state as NavState});
  if (homeSubmission.current.projectId !== projectId) {
    homeSubmission.current = {projectId, state: location.state as NavState};
  }
  const state = homeSubmission.current.state;
  const autoMessage = state?.autoMessage;
  const autoCitedContext = state?.citedContext || null;
  const autoCitedQuery = state?.citedQuery || null;
  const initialAttachments = state?.initialAttachments || [];

  useEffect(() => {
    onView();
    if (autoMessage || autoCitedContext || initialAttachments.length) {
      window.history.replaceState({...window.history.state, usr: null}, "");
    }
  }, [projectId, onView, autoMessage, autoCitedContext, initialAttachments.length]);

  return (
    <ChatSession
      headerActionsTarget={headerActionsTarget}
      projectId={projectId}
      canEdit={canEdit}
      preferredThreadId={preferredThreadId}
      onActiveThreadChange={threadId=>{const next=new URLSearchParams(searchParams);next.set("threadId",threadId);setSearchParams(next,{replace:true});}}
      variant="page"
      showSidePreview
      autoMessage={autoMessage}
      initialModel={state?.initialModel}
      autoCitedContext={autoCitedContext}
      autoCitedQuery={autoCitedQuery}
      initialAttachments={initialAttachments}
    />
  );
}
