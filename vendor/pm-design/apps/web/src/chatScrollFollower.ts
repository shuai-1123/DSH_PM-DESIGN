/** Follow content growth without treating a layout change as a user scroll. */
export function createChatScrollFollower(viewport: HTMLElement, content: HTMLElement) {
  let following = true;
  let paused = false;
  let lastTop = viewport.scrollTop;
  let frame = 0;
  let userScrollUntil = 0;
  let touchY: number|null = null;
  let destroyed=false;
  const userGesture=()=>{userScrollUntil=Date.now()+1000;};
  const schedule = () => {
    if (frame||destroyed) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!following || paused) return;
      viewport.scrollTop = viewport.scrollHeight;
      lastTop = viewport.scrollTop;
    });
  };
  const onScroll = () => {
    const top = viewport.scrollTop;
    if (top < lastTop - 1 && Date.now()<userScrollUntil) following = false;
    else if (viewport.scrollHeight - top - viewport.clientHeight < 80) following = true;
    lastTop = top;
  };
  const onWheel = (event: WheelEvent) => {
    userGesture();
    if (event.deltaY < 0) following = false;
  };
  const onPointerDown=()=>userGesture();
  const onKeyDown=(event:KeyboardEvent)=>{
    if((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]'))return;
    if(['ArrowUp','PageUp','Home'].includes(event.key)){userGesture();following=false;}
    else if(['ArrowDown','PageDown','End',' '].includes(event.key))userGesture();
  };
  const onTouchStart=(event:TouchEvent)=>{touchY=event.touches[0]?.clientY??null;};
  const onTouchMove=(event:TouchEvent)=>{const y=event.touches[0]?.clientY;if(y===undefined)return;userGesture();if(touchY!==null&&y>touchY)following=false;touchY=y;};
  viewport.addEventListener('pointerdown',onPointerDown,{passive:true});
  viewport.addEventListener('keydown',onKeyDown);
  viewport.addEventListener('touchstart',onTouchStart,{passive:true});
  viewport.addEventListener('touchmove',onTouchMove,{passive:true});
  viewport.addEventListener('scroll', onScroll, {passive:true});
  viewport.addEventListener('wheel', onWheel, {passive:true});
  const observer = new ResizeObserver(schedule);
  observer.observe(content);
  observer.observe(viewport);
  const mutations=typeof MutationObserver==='undefined'?null:new MutationObserver(schedule);
  mutations?.observe(content,{subtree:true,childList:true,characterData:true});
  schedule();
  return {
    schedule,
    resume() { following = true; userScrollUntil=0; schedule(); },
    setPaused(value: boolean) { paused = value; if (!value) schedule(); },
    destroy() {
      destroyed=true;
      cancelAnimationFrame(frame);
      mutations?.disconnect();
      observer.disconnect();
      viewport.removeEventListener('scroll', onScroll);
      viewport.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('pointerdown',onPointerDown);
      viewport.removeEventListener('keydown',onKeyDown);
      viewport.removeEventListener('touchstart',onTouchStart);
      viewport.removeEventListener('touchmove',onTouchMove);
    },
  };
}
